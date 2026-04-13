package auth

import (
	"context"
	"sync"
	"time"
)

type OTPRequestLimiter interface {
	Allow(ctx context.Context, emailHash, ip string) bool
}

type otpRateLimiter struct {
	mu sync.Mutex

	window         time.Duration
	maxPerEmail    int
	maxPerIP       int
	maxTrackedKeys int

	emailHits map[string][]time.Time
	ipHits    map[string][]time.Time
}

func NewInMemoryOTPRateLimiter(
	window time.Duration,
	maxPerEmail int,
	maxPerIP int,
	maxTrackedKeys int,
) OTPRequestLimiter {
	if maxTrackedKeys <= 0 {
		maxTrackedKeys = 100_000
	}
	return &otpRateLimiter{
		window:         window,
		maxPerEmail:    maxPerEmail,
		maxPerIP:       maxPerIP,
		maxTrackedKeys: maxTrackedKeys,
		emailHits:      make(map[string][]time.Time),
		ipHits:         make(map[string][]time.Time),
	}
}

func newOTPRateLimiter(window time.Duration, maxPerEmail, maxPerIP int) *otpRateLimiter {
	return NewInMemoryOTPRateLimiter(window, maxPerEmail, maxPerIP, 100_000).(*otpRateLimiter)
}

func (l *otpRateLimiter) Allow(_ context.Context, emailHash, ip string) bool {
	now := time.Now()
	cutoff := now.Add(-l.window)

	l.mu.Lock()
	defer l.mu.Unlock()

	// Opportunistic global cleanup to bound memory under abuse.
	if len(l.emailHits) > l.maxTrackedKeys || len(l.ipHits) > l.maxTrackedKeys {
		l.pruneAll(cutoff)
	}

	emailList := trimHits(l.emailHits[emailHash], cutoff)
	if len(emailList) >= l.maxPerEmail {
		if len(emailList) == 0 {
			delete(l.emailHits, emailHash)
		} else {
			l.emailHits[emailHash] = emailList
		}
		return false
	}
	emailList = append(emailList, now)
	l.emailHits[emailHash] = emailList

	if ip == "" {
		return true
	}

	ipList := trimHits(l.ipHits[ip], cutoff)
	if len(ipList) >= l.maxPerIP {
		if len(ipList) == 0 {
			delete(l.ipHits, ip)
		} else {
			l.ipHits[ip] = ipList
		}
		return false
	}
	ipList = append(ipList, now)
	l.ipHits[ip] = ipList

	return true
}

func (l *otpRateLimiter) pruneAll(cutoff time.Time) {
	for k, v := range l.emailHits {
		nv := trimHits(v, cutoff)
		if len(nv) == 0 {
			delete(l.emailHits, k)
			continue
		}
		l.emailHits[k] = nv
	}
	for k, v := range l.ipHits {
		nv := trimHits(v, cutoff)
		if len(nv) == 0 {
			delete(l.ipHits, k)
			continue
		}
		l.ipHits[k] = nv
	}
}

func trimHits(in []time.Time, cutoff time.Time) []time.Time {
	i := 0
	for i < len(in) && in[i].Before(cutoff) {
		i++
	}
	return in[i:]
}
