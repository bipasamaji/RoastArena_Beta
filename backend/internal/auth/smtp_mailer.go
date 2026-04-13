package auth

import (
	"context"
	"fmt"
	"net/smtp"
	"strconv"
)

type SMTPMailer struct {
	host     string
	port     int
	username string
	password string
	from     string
}

func NewSMTPMailer(host string, port int, username, password, from string) *SMTPMailer {
	return &SMTPMailer{
		host:     host,
		port:     port,
		username: username,
		password: password,
		from:     from,
	}
}

func (m *SMTPMailer) SendOTP(ctx context.Context, email, otp string) error {
	_ = ctx

	subject := "Your Login OTP"
	body := fmt.Sprintf("Your OTP is %s. It expires in 5 minutes.", otp)
	msg := "From: " + m.from + "\r\n" +
		"To: " + email + "\r\n" +
		"Subject: " + subject + "\r\n" +
		"\r\n" + body

	addr := m.host + ":" + strconv.Itoa(m.port)

	var auth smtp.Auth
	if m.username != "" {
		auth = smtp.PlainAuth("", m.username, m.password, m.host)
	}

	return smtp.SendMail(addr, auth, m.from, []string{email}, []byte(msg))
}
