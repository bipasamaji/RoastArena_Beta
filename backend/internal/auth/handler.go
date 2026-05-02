package auth

import (
	"encoding/json"
	"io"
	"net"
	"net/http"
	"net/mail"
	"net/url"
	"strings"
	"time"
)

type Handler struct {
	svc               *Service
	google            *GoogleOAuth
	oauthRedirectBase string
	corsOrigin        string // e.g. "http://localhost:5173"
}

func NewHandler(svc *Service, google *GoogleOAuth, oauthRedirectBase string, corsOrigin string) *Handler {
	base := strings.TrimSpace(oauthRedirectBase)
	base = strings.TrimRight(base, "/")
	return &Handler{
		svc:               svc,
		google:            google,
		oauthRedirectBase: base,
		corsOrigin:        strings.TrimSpace(corsOrigin),
	}
}

func (h *Handler) Register(mux *http.ServeMux) {
	cors := h.corsMiddleware
	mux.HandleFunc("/auth/email/request-otp", cors(h.requestOTP))
	mux.HandleFunc("/auth/email/verify-otp", cors(h.verifyOTP))
	mux.HandleFunc("/auth/oauth/google/start", cors(h.googleStart))
	mux.HandleFunc("/auth/oauth/google/callback", h.googleCallback)
	mux.HandleFunc("/auth/refresh", cors(h.refresh))
	mux.HandleFunc("/auth/logout", cors(h.logout))
}

// corsMiddleware reflects the exact request Origin (when it matches the allowed
// origin) instead of using "*". This is required when credentials:include is set
// — browsers forbid wildcards in that mode.
func (h *Handler) corsMiddleware(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		allowed := h.corsOrigin
		if allowed == "" {
			allowed = origin // dev fallback: allow whatever origin is asking
		}
		if origin != "" {
			w.Header().Set("Access-Control-Allow-Origin", allowed)
			w.Header().Set("Access-Control-Allow-Credentials", "true")
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next(w, r)
	}
}

type requestOTPInput struct {
	Email string `json:"email"`
}

func clientIP(r *http.Request) string {
	remoteIP := remoteAddrIP(r.RemoteAddr)
	if remoteIP == "" {
		return ""
	}

	// Only trust forwarded headers when request came through a trusted proxy.
	if isTrustedProxyIP(remoteIP) {
		if ip := firstForwardedIP(r.Header.Get("X-Forwarded-For")); ip != "" {
			return ip
		}
		if ip := strings.TrimSpace(r.Header.Get("X-Real-IP")); net.ParseIP(ip) != nil {
			return ip
		}
	}

	return remoteIP
}

func remoteAddrIP(remoteAddr string) string {
	host, _, err := net.SplitHostPort(remoteAddr)
	if err != nil {
		if net.ParseIP(strings.TrimSpace(remoteAddr)) != nil {
			return strings.TrimSpace(remoteAddr)
		}
		return ""
	}
	if net.ParseIP(host) == nil {
		return ""
	}
	return host
}

func firstForwardedIP(xff string) string {
	if strings.TrimSpace(xff) == "" {
		return ""
	}
	parts := strings.Split(xff, ",")
	for _, p := range parts {
		ip := strings.TrimSpace(p)
		if net.ParseIP(ip) != nil {
			return ip
		}
	}
	return ""
}

func isTrustedProxyIP(ip string) bool {
	parsed := net.ParseIP(ip)
	if parsed == nil {
		return false
	}
	return parsed.IsLoopback() || parsed.IsPrivate()
}

func (h *Handler) requestOTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	defer r.Body.Close()

	var in requestOTPInput
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()

	if err := dec.Decode(&in); err != nil {
		http.Error(w, "bad payload", http.StatusBadRequest)
		return
	}
	if err := dec.Decode(&struct{}{}); err != io.EOF {
		http.Error(w, "bad payload", http.StatusBadRequest)
		return
	}

	email := strings.ToLower(strings.TrimSpace(in.Email))
	if email == "" {
		http.Error(w, "email is required", http.StatusBadRequest)
		return
	}
	if _, err := mail.ParseAddress(email); err != nil {
		http.Error(w, "invalid email", http.StatusBadRequest)
		return
	}

	_ = h.svc.RequestEmailOTP(r.Context(), email, clientIP(r))
	w.WriteHeader(http.StatusAccepted)
	_, _ = w.Write([]byte("{\"status\":\"ok\"}"))
}

type verifyOTPInput struct {
	Email string `json:"email"`
	OTP   string `json:"otp"`
}

func (h *Handler) verifyOTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	var in verifyOTPInput
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		http.Error(w, "bad payload", http.StatusBadRequest)
		return
	}
	access, refresh, err := h.svc.VerifyEmailOTP(r.Context(), in.Email, in.OTP, r.UserAgent(), clientIP(r))
	if err != nil {
		http.Error(w, "invalid otp", http.StatusUnauthorized)
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "refresh_token",
		Value:    refresh,
		Path:     "/",
		HttpOnly: true,
		Secure:   false, // set true in production (HTTPS only)
		SameSite: http.SameSiteLaxMode,
	})
	_ = json.NewEncoder(w).Encode(map[string]string{"access_token": access})
}

func (h *Handler) refresh(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	c, err := r.Cookie("refresh_token")
	if err != nil {
		http.Error(w, "missing refresh token", http.StatusUnauthorized)
		return
	}
	access, refresh, err := h.svc.Refresh(r.Context(), c.Value, r.UserAgent(), clientIP(r))
	if err != nil {
		http.Error(w, "invalid refresh token", http.StatusUnauthorized)
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "refresh_token",
		Value:    refresh,
		Path:     "/",
		HttpOnly: true,
		Secure:   false, // set true in production (HTTPS only)
		SameSite: http.SameSiteLaxMode,
	})
	_ = json.NewEncoder(w).Encode(map[string]string{"access_token": access})
}

func (h *Handler) logout(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	c, err := r.Cookie("refresh_token")
	if err == nil {
		_ = h.svc.Logout(r.Context(), c.Value)
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "refresh_token",
		Value:    "",
		MaxAge:   -1,
		Path:     "/",
		HttpOnly: true,
		Secure:   false, // set true in production (HTTPS only)
		SameSite: http.SameSiteLaxMode,
	})
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) googleStart(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	redirectURI := h.sanitizeOAuthRedirect(r.URL.Query().Get("redirect_uri"))
	if redirectURI != "" {
		http.SetCookie(w, buildOAuthRedirectCookie(redirectURI))
	}

	state, err := NewState()
	if err != nil {
		http.Error(w, "state error", http.StatusInternalServerError)
		return
	}
	http.SetCookie(w, BuildCookie(state))
	http.Redirect(w, r, h.google.AuthURL(state), http.StatusFound)
}

func (h *Handler) googleCallback(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	state := r.URL.Query().Get("state")
	code := r.URL.Query().Get("code")

	c, err := r.Cookie("oauth_state")
	if err != nil || !SafeStateEqual(state, c.Value) {
		http.Error(w, "invalid oauth state", http.StatusBadRequest)
		return
	}

	info, err := h.google.ExchangeAndFetch(r.Context(), code)
	if err != nil || info.Email == "" || !info.EmailVerified {
		http.Error(w, "oauth failed", http.StatusUnauthorized)
		return
	}

	oauthEmail := normalizeEmail(info.Email)
	oauthEmailHash := HashEmail(oauthEmail)

	u, err := h.svc.repo.GetUserByOAuthIdentity(r.Context(), "google", info.Sub)
	if err != nil {
		u, err = h.svc.repo.GetOrCreateUserByEmail(r.Context(), oauthEmailHash)
		if err != nil {
			http.Error(w, "auth failed", http.StatusUnauthorized)
			return
		}
		if err := h.svc.repo.UpsertOAuthIdentity(r.Context(), u.ID.String(), "google", info.Sub, oauthEmailHash); err != nil {
			http.Error(w, "auth failed", http.StatusInternalServerError)
			return
		}
	}

	access, err := h.svc.tokens.NewAccessToken(u.ID.String(), u.EmailHash, h.svc.accessTTL)
	if err != nil {
		http.Error(w, "token failed", http.StatusInternalServerError)
		return
	}
	refresh, err := genRefreshToken()
	if err != nil {
		http.Error(w, "token failed", http.StatusInternalServerError)
		return
	}
	if err := h.svc.repo.CreateSession(r.Context(), u.ID.String(), refresh, r.UserAgent(), clientIP(r), time.Now().Add(h.svc.refreshTTL)); err != nil {
		http.Error(w, "session failed", http.StatusInternalServerError)
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "refresh_token",
		Value:    refresh,
		Path:     "/",
		HttpOnly: true,
		Secure:   false, // set true in production (HTTPS only)
		SameSite: http.SameSiteLaxMode,
	})
	http.SetCookie(w, &http.Cookie{
		Name:     "oauth_state",
		Value:    "",
		Path:     "/auth/oauth/google",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   false, // set true in production (HTTPS only)
		SameSite: http.SameSiteLaxMode,
	})
	redirectURI := h.readOAuthRedirect(r)
	http.SetCookie(w, clearOAuthRedirectCookie())
	if redirectURI != "" {
		if target, err := url.Parse(redirectURI); err == nil {
			q := target.Query()
			q.Set("accessToken", access)
			q.Set("auth_provider", "google")
			target.RawQuery = q.Encode()
			http.Redirect(w, r, target.String(), http.StatusFound)
			return
		}
	}
	_ = json.NewEncoder(w).Encode(map[string]string{"access_token": access})
}

func (h *Handler) sanitizeOAuthRedirect(raw string) string {
	raw = strings.TrimSpace(raw)
	if raw == "" || h.oauthRedirectBase == "" {
		return ""
	}
	base, err := url.Parse(h.oauthRedirectBase)
	if err != nil || base.Scheme == "" || base.Host == "" {
		return ""
	}
	parsed, err := url.Parse(raw)
	if err != nil {
		return ""
	}
	if parsed.IsAbs() {
		if parsed.Scheme != "http" && parsed.Scheme != "https" {
			return ""
		}
		if !sameOrigin(base, parsed) {
			return ""
		}
		return parsed.String()
	}
	if strings.HasPrefix(parsed.Path, "/") {
		resolved := base.ResolveReference(parsed)
		if !sameOrigin(base, resolved) {
			return ""
		}
		return resolved.String()
	}
	return ""
}

func (h *Handler) readOAuthRedirect(r *http.Request) string {
	c, err := r.Cookie("oauth_redirect")
	if err != nil {
		return ""
	}
	decoded, err := url.QueryUnescape(c.Value)
	if err != nil {
		return ""
	}
	return h.sanitizeOAuthRedirect(decoded)
}

func sameOrigin(a, b *url.URL) bool {
	return strings.EqualFold(a.Scheme, b.Scheme) && strings.EqualFold(a.Host, b.Host)
}

func buildOAuthRedirectCookie(v string) *http.Cookie {
	return &http.Cookie{
		Name:     "oauth_redirect",
		Value:    url.QueryEscape(v),
		Path:     "/auth/oauth/google",
		HttpOnly: true,
		Secure:   false, // set true in production (HTTPS only)
		SameSite: http.SameSiteLaxMode,
		MaxAge:   600,
	}
}

func clearOAuthRedirectCookie() *http.Cookie {
	return &http.Cookie{
		Name:     "oauth_redirect",
		Value:    "",
		Path:     "/auth/oauth/google",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   false, // set true in production (HTTPS only)
		SameSite: http.SameSiteLaxMode,
	}
}
