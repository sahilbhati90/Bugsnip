# Environment Variables & Configuration

This document specifies the required and optional environment variables for running Bugsnip.

## Backend (Spring Boot)

Configuration is loaded from the root `.env` file upon startup (or via system environment variables).

### Required Variables

| Variable | Description | Example / Notes |
|---|---|---|
| `DB_PASSWORD` | MySQL database user password | Must match the password configured on your MySQL database. No default. |
| `JWT_SECRET` | 256-bit secret key used for signing and verifying JWT tokens (HMAC-SHA256) | Must be at least 32 characters or base64-encoded 256-bit string. **No default value**: the application fails fast if missing. |

### Optional Variables (with Defaults)

| Variable | Default Value | Description |
|---|---|---|
| `SERVER_PORT` | `8080` | Port for the Spring Boot application |
| `FRONTEND_URL` | `http://localhost:4321` | Allowed origin for CORS headers |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `bugsnip_db` | MySQL database name |
| `DB_USERNAME` | `myuser` | MySQL database username |
| `JWT_COOKIE_SECURE` | `false` | Set to `true` in production (HTTPS) for `Secure` cookie flag |
| `GOOGLE_CLIENT_ID` | placeholder | Google OAuth2 Client ID |
| `GOOGLE_CLIENT_SECRET` | placeholder | Google OAuth2 Client Secret |
| `GITHUB_CLIENT_ID` | placeholder | GitHub OAuth2 Client ID |
| `GITHUB_CLIENT_SECRET` | placeholder | GitHub OAuth2 Client Secret |
| `JUDGE0_BASE_URL` | `https://ce.judge0.com` | Base URL for Judge0 code execution API |
| `JUDGE0_API_KEY` | *(empty)* | RapidAPI Key if using RapidAPI Judge0 |
| `MAIL_HOST` | `localhost` | SMTP host (e.g. MailDev for local testing) |
| `MAIL_PORT` | `1025` | SMTP port |

---

## Frontend (Astro)

Located under `frontend/`. Configuration is read from `frontend/.env`.

| Variable | Default Value | Description |
|---|---|---|
| `PUBLIC_API_BASE_URL` | `http://localhost:8080` | Base URL of the Spring Boot backend REST API |
