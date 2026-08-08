package auth

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"strings"
	"time"

	"github.com/RajThak-998/rhy/backend/internal/user"
)

type Service struct {
	repo   *user.UserRepository
	tokens TokenIssuer

	accessTTL  time.Duration
	refreshTTL time.Duration
}

func NewService(
	repo *user.UserRepository,
	tokens TokenIssuer,
	accessTTL, refreshTTL time.Duration,
) *Service {
	return &Service{
		repo:       repo,
		tokens:     tokens,
		accessTTL:  accessTTL,
		refreshTTL: refreshTTL,
	}
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func genRefreshToken() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(buf), nil
}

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

func (s *Service) Logout(ctx context.Context, refreshToken string) error {
	return s.repo.RevokeSessionByRefreshToken(ctx, refreshToken)
}
