-- Migration: Set email_verified = true for existing rows so existing users are not locked out
UPDATE users
SET email_verified = TRUE
WHERE email_verified = FALSE;
