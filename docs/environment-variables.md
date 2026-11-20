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
| `AI_ENABLED` | `true` | Globally enable or disable backend AI capabilities |
| `GEMINI_API_KEY` | *(empty)* | Google Gemini API Key (sent via `x-goog-api-key` header; missing key defaults AI to safe disabled mode) |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Default Gemini model identifier |
| `GEMINI_BASE_URL` | `https://generativelanguage.googleapis.com` | Gemini REST endpoint base URL |
| `GEMINI_CONNECT_TIMEOUT_MS` | `3000` | HTTP connect timeout in milliseconds |
| `GEMINI_READ_TIMEOUT_MS` | `20000` | HTTP read timeout in milliseconds |
| `GEMINI_DEFAULT_TEMPERATURE` | `0.1` | Sampling temperature for generative requests |
| `GEMINI_DEFAULT_THINKING_LEVEL` | `low` | Reasoning depth tier (`minimal`, `low`, `medium`, `high`) |
| `GEMINI_MAX_OUTPUT_TOKENS_CAP` | `2048` | Maximum output token generation ceiling |
| `GEMINI_TOTAL_TIMEOUT_BUDGET_MS` | `25000` | Max cumulative wall-clock budget for request attempts and retries |
| `AI_RATE_LIMIT_PER_MINUTE` | `10` | Per-user rate limit (AI calls per 60 seconds) |
| `AI_RATE_LIMIT_PER_DAY` | `100` | Per-user daily rate limit (AI calls per 24 hours) |
| `AI_TOKENS_PER_USER_PER_DAY` | `50000` | Per-user daily token ceiling |
| `AI_GLOBAL_DAILY_TOKEN_CAP` | `500000` | Global daily token consumption ceiling |
| `AI_MAX_LEARNER_TEXT_LENGTH` | `2000` | Maximum length of learner input before sanitization truncation |
| `AI_CIRCUIT_BREAKER_FAILURE_THRESHOLD` | `5` | Consecutive failures before circuit transitions to OPEN |
| `AI_CIRCUIT_BREAKER_COOLDOWN_MS` | `60000` | Cooldown period before trial call in HALF_OPEN |
| `TUTOR_INTERACTIONS_RETENTION_DAYS` | `90` | Data retention policy: days after which student tutor interactions are permanently purged by scheduled cleanup job |

---

## Frontend (Astro)

Located under `frontend/`. Configuration is read from `frontend/.env`.

| Variable | Default Value | Description |
|---|---|---|
| `PUBLIC_API_BASE_URL` | `http://localhost:8080` | Base URL of the Spring Boot backend REST API |
