// =========================
// COMPLETE AUTH SERVICE (FINAL VERSION)
// =========================

// Source reference: fileciteturn3file0

package auth

import (
	"context"
	"crypto/hmac"
	"errors"
	"log"
	"strings"
	"time"

	"github.com/RajThak-998/rhy/backend/internal/user"
)

// =========================
// SERVICE STRUCT
// =========================

type Service struct {
	repo       *user.UserRepository
	mailer     Mailer
	tokens     TokenIssuer
	otpLimiter *otpRateLimiter

	otpTTL         time.Duration
	otpPepper      string
	accessTTL      time.Duration
	refreshTTL     time.Duration
	maxOTPAttempts int
}

// =========================
// CONSTRUCTOR
// =========================

func NewService(
	repo *user.UserRepository,
	mailer Mailer,
	tokens TokenIssuer,
	otpTTL, accessTTL, refreshTTL time.Duration,
	otpPepper string,
) *Service {
	return &Service{
		repo:           repo,
		mailer:         mailer,
		tokens:         tokens,
		otpLimiter:     newOTPRateLimiter(15*time.Minute, 5, 20),
		otpTTL:         otpTTL,
		otpPepper:      otpPepper,
		accessTTL:      accessTTL,
		refreshTTL:     refreshTTL,
		maxOTPAttempts: 5,
	}
}

// =========================
// REQUEST OTP
// =========================

func (s *Service) RequestEmailOTP(ctx context.Context, email, ip string) error {
	email = normalizeEmail(email)
	emailHash := HashEmail(email)
	maskedEmail := maskEmail(email)

	if !s.otpLimiter.Allow(ctx, emailHash, ip) {
		log.Printf("auth otp rate-limited email=%s ip=%s", maskedEmail, ip)
		return nil
	}

	otp, err := genOTP()
	if err != nil {
		log.Printf("auth otp generate failed email=%s err=%v", maskedEmail, err)
		return err
	}

	otpHash := hashOTP(email, otp, s.otpPepper)
	if err := s.repo.CreateOTPChallenge(ctx, emailHash, otpHash, time.Now().Add(s.otpTTL)); err != nil {
		log.Printf("auth otp store failed email=%s err=%v", maskedEmail, err)
		return err
	}

	if err := s.mailer.SendOTP(ctx, email, otp); err != nil {
		log.Printf("auth otp send failed email=%s err=%v", maskedEmail, err)
		return err
	}

	log.Printf("auth otp sent email=%s", maskedEmail)
	return nil
}

// =========================
// HELPERS
// =========================

func maskEmail(email string) string {
	at := strings.Index(email, "@")
	if at <= 1 {
		return "***"
	}

	local := email[:at]
	domain := email[at+1:]

	if len(local) <= 2 {
		return local[:1] + "***@" + domain
	}

	return local[:1] + "***" + local[len(local)-1:] + "@" + domain
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func normalizeOTP(otp string) string {
	return strings.TrimSpace(otp)
}

// =========================
// VERIFY OTP
// =========================

func (s *Service) VerifyEmailOTP(
	ctx context.Context,
	email, otp, userAgent, ip string,
) (accessToken, refreshToken string, err error) {
	email = normalizeEmail(email)
	emailHash := HashEmail(email)
	otp = normalizeOTP(otp)
	maskedEmail := maskEmail(email)

	ch, err := s.repo.GetLatestActiveOTPChallenge(ctx, emailHash)
	if err != nil {
		log.Printf("auth otp verify failed email=%s reason=no_challenge err=%v", maskedEmail, err)
		return "", "", errors.New("invalid otp")
	}
	if ch.ExpiresAt.Before(time.Now()) {
		log.Printf("auth otp verify failed email=%s reason=expired challenge_id=%s", maskedEmail, ch.ID)
		return "", "", errors.New("otp expired")
	}
	if ch.Attempts >= s.maxOTPAttempts {
		log.Printf("auth otp verify failed email=%s reason=attempts_exceeded challenge_id=%s attempts=%d", maskedEmail, ch.ID, ch.Attempts)
		return "", "", errors.New("otp attempts exceeded")
	}

	expected := hashOTP(email, otp, s.otpPepper)
	if !hmac.Equal([]byte(ch.OTPHash), []byte(expected)) {
		_ = s.repo.IncrementOTPAttempts(ctx, ch.ID)
		log.Printf("auth otp verify failed email=%s reason=hash_mismatch challenge_id=%s", maskedEmail, ch.ID)
		return "", "", errors.New("invalid otp")
	}

	if err := s.repo.ConsumeOTPChallenge(ctx, ch.ID); err != nil {
		if errors.Is(err, user.ErrOTPAlreadyConsumed) {
			log.Printf("auth otp verify failed email=%s reason=already_consumed challenge_id=%s", maskedEmail, ch.ID)
			return "", "", errors.New("invalid otp")
		}
		log.Printf("auth otp consume failed email=%s challenge_id=%s err=%v", maskedEmail, ch.ID, err)
		return "", "", err
	}

	u, err := s.repo.GetOrCreateUserByEmail(ctx, emailHash)
	if err != nil {
		log.Printf("auth otp verify failed email=%s reason=get_or_create_user err=%v", maskedEmail, err)
		return "", "", err
	}

	accessToken, err = s.tokens.NewAccessToken(u.ID.String(), u.EmailHash, s.accessTTL)
	if err != nil {
		log.Printf("auth otp verify failed email=%s reason=access_token err=%v", maskedEmail, err)
		return "", "", err
	}

	refreshToken, err = genRefreshToken()
	if err != nil {
		log.Printf("auth otp verify failed email=%s reason=refresh_token_gen err=%v", maskedEmail, err)
		return "", "", err
	}

	if err := s.repo.CreateSession(ctx, u.ID.String(), refreshToken, userAgent, ip, time.Now().Add(s.refreshTTL)); err != nil {
		log.Printf("auth otp verify failed email=%s reason=create_session err=%v", maskedEmail, err)
		return "", "", err
	}

	log.Printf("auth otp verified email=%s user_id=%s", maskedEmail, u.ID)
	return accessToken, refreshToken, nil
}

// =========================
// REFRESH TOKEN
// =========================

func (s *Service) Refresh(
	ctx context.Context,
	oldRefreshToken, userAgent, ip string,
) (newAccess, newRefresh string, err error) {
	newRefresh, err = genRefreshToken()
	if err != nil {
		return "", "", err
	}

	userID, err := s.repo.RotateSession(
		ctx,
		oldRefreshToken,
		newRefresh,
		userAgent,
		ip,
		time.Now().Add(s.refreshTTL),
	)
	if err != nil {
		if errors.Is(err, user.ErrUserNotFound) {
			return "", "", errors.New("invalid refresh token")
		}
		return "", "", err
	}

	newAccess, err = s.tokens.NewAccessToken(userID, "", s.accessTTL)
	if err != nil {
		return "", "", err
	}

	return newAccess, newRefresh, nil
}

// =========================
// LOGOUT
// =========================

func (s *Service) Logout(ctx context.Context, refreshToken string) error {
	return s.repo.RevokeSessionByRefreshToken(ctx, refreshToken)
}
