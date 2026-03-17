package user

import "time"

type User struct {
	ID		string
	Email	string
	PasswordHash	string
	Username	string
	Verified	bool	
	CreatedAt	time.Time
}