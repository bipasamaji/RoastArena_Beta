package auth

import (
	"encoding/json"
	"net/http"
	"time"
)

type Handler struct {
	svc    *Service
	google *GoogleOAuth
}

func NewHandler(svc *Service, google *GoogleOAuth) *Handler {
	return &Handler{svc: svc, google: google}
}

func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("/auth/email/request-otp", h.requestOTP)
	mux.HandleFunc("/auth/email/verify-otp", h.verifyOTP)					
	mux.HandleFunc("/auth/oauth/google/start", h.googleStart)
	mux.HandleFunc("/auth/oauth/google/callback", h.googleCallback)
	mux.HandleFunc("/auth/refresh", h.refresh)
	mux.HandleFunc("/auth/logout", h.logout)
}

type requestOTPInput struct {
	Email string `json:"email"`
}

func (h *Handler) requestOTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	var in requestOTPInput
	_ = json.NewDecoder(r.Body).Decode(&in)
	// Return generic response to prevent user enumeration
	_ = h.svc.RequestEmailOTP(r.Context(), in.Email)
	w.WriteHeader(http.StatusAccepted)
	_, _ = w.Write([]byte(`{"status":"ok"}`))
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
	access, refresh, err := h.svc.VerifyEmailOTP(r.Context(), in.Email, in.OTP, r.UserAgent(), r.RemoteAddr)
	if err != nil {
		http.Error(w, "invalid otp", http.StatusUnauthorized)
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "refresh_token",
		Value:    refresh,
		Path:     "/",
		HttpOnly: true,
		Secure:   true,
		SameSite: http.SameSiteLaxMode,
	})
	_ = json.NewEncoder(w).Encode(map[string]string{"access_token": access})
}

func (h *Handler) refresh(w http.ResponseWriter, r *http.Request) {
	c, err := r.Cookie("refresh_token")
	if err != nil {
		http.Error(w, "missing refresh token", http.StatusUnauthorized)
		return
	}
	access, refresh, err := h.svc.Refresh(r.Context(), c.Value, r.UserAgent(), r.RemoteAddr)
	if err != nil {
		http.Error(w, "invalid refresh token", http.StatusUnauthorized)
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "refresh_token",
		Value:    refresh,
		Path:     "/",
		HttpOnly: true,
		Secure:   true,
		SameSite: http.SameSiteLaxMode,
	})
	_ = json.NewEncoder(w).Encode(map[string]string{"access_token": access})
}

func (h *Handler) logout(w http.ResponseWriter, r *http.Request) {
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
		Secure:   true,
		SameSite: http.SameSiteLaxMode,
	})
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) googleStart(w http.ResponseWriter, r *http.Request) {
	state, err := NewState()
	if err != nil {
		http.Error(w, "state error", http.StatusInternalServerError)
		return
	}
	http.SetCookie(w, BuildCookie(state))
	http.Redirect(w, r, h.google.AuthURL(state), http.StatusFound)
}

func (h *Handler) googleCallback(w http.ResponseWriter, r *http.Request) {
	state := r.URL.Query().Get("state")
	code := r.URL.Query().Get("code")

	c, err := r.Cookie("oauth_state")
	if err != nil || !SafeStateEqual(state, c.Value) {
		http.Error(w, "invalid oauth state", http.StatusBadRequest)
		return
	}

	info, err := h.google.ExchangeAndFetch(r.Context(), code)
	if err != nil || info.Email == "" {
		http.Error(w, "oauth failed", http.StatusUnauthorized)
		return
	}

	// Existing by provider link
	u, err := h.svc.repo.GetUserByOAuthIdentity(r.Context(), "google", info.Sub)
	if err != nil {
		// fallback by email for first-time link
		u, err = h.svc.repo.GetOrCreateUserByEmail(r.Context(), info.Email)
		if err != nil {
			http.Error(w, "auth failed", http.StatusUnauthorized)
			return
		}
		if err := h.svc.repo.UpsertOAuthIdentity(r.Context(), u.ID.String(), "google", info.Sub, info.Email); err != nil {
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
	if err := h.svc.repo.CreateSession(r.Context(), u.ID.String(), refresh, r.UserAgent(), r.RemoteAddr, time.Now().Add(h.svc.refreshTTL)); err != nil {
		http.Error(w, "session failed", http.StatusInternalServerError)
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "refresh_token",
		Value:    refresh,
		Path:     "/",
		HttpOnly: true,
		Secure:   true,
		SameSite: http.SameSiteLaxMode,
	})
	_ = json.NewEncoder(w).Encode(map[string]string{"access_token": access})
}
