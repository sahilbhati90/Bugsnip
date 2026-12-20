# BugSnip

![Status](https://img.shields.io/badge/status-early%20development-orange) ![Java](https://img.shields.io/badge/Java-25-22577A) ![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4%20snapshot-427A28) ![Astro](https://img.shields.io/badge/Astro-7-6236AD) ![React](https://img.shields.io/badge/React-19-14657D)

**Ask a computer science question, explore an explanation, and practice writing code in one web application.**

BugSnip is an early-stage AI-powered learning platform for computer science students. Its goal is to make it easier to move from an explanation to a working program without installing a compiler or switching between unrelated tools.

> **Repository status** — This README describes the full development workspace. The public main branch currently lacks the separate `frontend/` directory and parts of the tutor implementation. A clone of this branch alone cannot reproduce the full demo. The setup and test instructions below identify which components you need.

## Why BugSnip?

A student learning recursion might need a call-stack diagram, a simpler follow-up explanation, and a small exercise to test their understanding. Those activities often happen across a tutorial, a chat window, and a coding judge. BugSnip brings them into the browser. The tutor uses recent conversation history, and students choose exercises to try in the practice workspace.

## Implemented in the development workspace

| Area | What students can do |
| --- | --- |
| Ask Tutor | Stream explanations, ask follow-up questions, and reopen the latest saved conversation. Responses can include formatted code, tables, and Mermaid diagrams. |
| Programming practice | Browse problems, inspect examples, edit starter code in Monaco, run code, submit solutions, and review verdicts and submission history. The editor offers Python, Java, C++, and JavaScript. |
| Courses | Browse the Java course and select a module. The lesson player is a placeholder. |
| Accounts | Verify email, reset passwords, sign in with Google or GitHub, manage preferences, export data, and delete an account. |
| Utilities | Format JSON, compare text, work with Base64, and process documents or media. Some conversions require server-side processing. |

### Example learning session

1. Sign in and open `/dashboard`. Ask “How does a stack differ from a queue? Show a table.”
2. Follow up with “Trace what happens when I insert 3, 5, and 8, then remove one item.” Reload the page to check the saved thread.
3. Open `/problems`, choose an exercise, and run its starter code. Modify the solution, submit it, and inspect `/submissions`.

AI explanations can be wrong. Trace examples by hand and test the behavior of your code.

## System architecture

```mermaid
flowchart TD
    B[Browser · React and Monaco] -->|Pages and file tools| A[Astro · Node SSR]
    B -->|REST and streamed replies| S[Spring Boot · Java]
    S -->|Spring Data JPA| D[(MySQL)]
    S -->|Chat context| G[Groq]
    S -->|Code and test inputs| J[Judge0]
    S -->|Verification and recovery| M[SMTP]
```

Astro serves pages and mounts interactive React components. TypeScript and Tailwind CSS support the interface. The browser calls Spring Security-protected APIs directly. Astro also provides separate file-processing endpoints on its own origin.

**Tutor lifecycle.** Spring checks conversation ownership, stores the student message, and reserves an assistant message. The prompt builder selects up to 12 recent history entries after filtering. Groq streams text to the backend, which emits `chunk`, `done`, or `error` events. The service finalizes the assistant message separately so the database transaction does not span the network stream. A client message ID helps detect repeated requests.

**Persistence.** MySQL stores users, preferences, verification and reset records, problems, starter code, test cases, submissions, tutor conversations, and messages. The development configuration uses Hibernate schema updates and disables Flyway. The startup seeder can update existing problem records. Use a dedicated development database.

**Data boundaries.** Tutor input and selected context go to Groq. Code and test data go to the configured Judge0 instance. Some file tools upload content to the Astro server. Keep private data and credentials out of prompts, submissions, and test files.

## API guide

Paths are relative to the Spring server in the full workspace. Login uses an HTTP-only JWT cookie. Send credentials on cross-origin browser requests.

| Resource | Methods and paths | Access |
| --- | --- | --- |
| Registration | POST `/api/auth/signup`, `/api/auth/verify-email`, `/api/auth/resend-code` | Public |
| Sessions | POST `/api/auth/login`, `/api/auth/logout` | Public routes |
| Recovery | POST `/api/auth/forgot-password`, `/api/auth/verify-reset-code`, `/api/auth/reset-password` | Public |
| Problems | GET `/api/problems`, `/api/problems/{slug}` | Public |
| Execution | POST `/api/problems/{slug}/run` or `/api/problems/{slug}/submit` | Signed in |
| History | GET `/api/problems/{slug}/submissions`, `/api/submissions`, `/api/submissions/{id}` | Signed in |
| Tutor | GET `/api/tutor/conversations/current` or `/api/tutor/conversations/{conversationId}` | Signed in |
| Messages | POST `/api/tutor/messages` or `/api/tutor/messages/stream` | Signed in |
| Account | GET, PATCH, DELETE `/api/users/me` · GET, PATCH `/api/users/me/settings` · GET `/api/users/me/export` | Signed in |

Use a streaming HTTP client for the POST endpoint. The request supports `content`, `clientMessageId`, and `conversationId` for an existing thread. The response uses `text/event-stream`.

## Repository map

| Path | Purpose |
| --- | --- |
| [pom.xml](pom.xml) | Maven dependencies and Java target |
| [src](src) | Java application, configuration, resources, and tests |
| [.env.example](.env.example) | Backend configuration template |
| [brand-assets](brand-assets) | Project branding |
| `frontend/src/` | Astro routes, React workspaces, styles, and API clients in the full workspace |
| `frontend/server-tools/` | File-processing services in the full workspace |
| `frontend/tests/` | Playwright browser tests in the full workspace |

## Local development

### 1. Check prerequisites

Start in the repository root. The full workspace uses JDK 25, Node.js 22.12.0 or newer, npm, and MySQL. Use the included Maven wrapper. The development build uses Spring Boot `4.0.10-SNAPSHOT` and needs access to the configured snapshot repository on first build.

```sh
java -version
node --version
npm --version
mysql --version
```

Check your checkout for `TutorController.java`, `frontend/package.json`, and `frontend/public/monaco/vs/` before attempting the complete learning session. If a component is missing, skip the steps that depend on it.

### 2. Prepare a local database

Replace the password placeholder before running this SQL with a MySQL administrator account.

```sql
CREATE DATABASE bugsnip_db CHARACTER SET utf8mb4;
CREATE USER 'bugsnip_dev'@'localhost' IDENTIFIED BY 'REPLACE_WITH_LOCAL_PASSWORD';
GRANT ALL PRIVILEGES ON bugsnip_db.* TO 'bugsnip_dev'@'localhost';
```

### 3. Configure the backend

Copy the template with `cp -n .env.example .env`. Check the configuration bindings in your checkout. For the full workspace, generate a unique signing secret with `openssl rand -hex 32` and replace both placeholders below. Never commit local secrets.

```dotenv
SERVER_PORT=8080
FRONTEND_URL=http://localhost:4321
DB_HOST=localhost
DB_PORT=3306
DB_NAME=bugsnip_db
DB_USERNAME=bugsnip_dev
DB_PASSWORD=REPLACE_WITH_LOCAL_PASSWORD
JWT_SECRET=REPLACE_WITH_GENERATED_SECRET
JWT_COOKIE_SECURE=false
MAIL_HOST=localhost
MAIL_PORT=1025
MAIL_SMTP_AUTH=false
MAIL_STARTTLS=false
```

The development entry point reads `.env` from its working directory. Existing environment variables and JVM properties take precedence. A supplied `DB_URL` overrides the assembled JDBC URL. Use secure cookies over HTTPS in deployment.

| Integration | Configuration |
| --- | --- |
| Groq | Set `GROQ_API_KEY` for live replies. Check `GROQ_MODEL`, `GROQ_BASE_URL`, and `GROQ_TIMEOUT_SECONDS`. |
| Judge0 | Configure `JUDGE0_BASE_URL` and any required `JUDGE0_API_KEY`, `JUDGE0_API_HOST`, or `JUDGE0_AUTH_TOKEN`. Verify supported languages and service limits. |
| Email | Run a local SMTP catcher on port 1025 for verification and recovery. Configure authentication, sender, and TLS for a hosted provider. |
| OAuth | Set the Google or GitHub client ID and secret. Register `http://localhost:8080/login/oauth2/code/google` or `http://localhost:8080/login/oauth2/code/github` with the provider. |
| File tools | Media and office conversions may require FFmpeg, FFprobe, or LibreOffice on the server. |

### 4. Start Spring Boot

```sh
./mvnw spring-boot:run
```

On Windows use `mvnw.cmd spring-boot:run`. For the practice API, check the public problem list with `curl -i http://localhost:8080/api/problems`.

### 5. Start the website with the full frontend checkout

From a second terminal at the repository root, run the following commands.

```sh
cd frontend
cp -n .env.example .env
npm ci
npm run dev
```

Set `PUBLIC_API_BASE_URL=http://localhost:8080` in `frontend/.env` and restart Astro if needed. Keep service credentials on the backend. Open `http://localhost:4321/signup` and retrieve the verification code from the local mail catcher. Keep the browser origin consistent with `FRONTEND_URL`.

For a standalone Node build, stop the dev server and run `npm run build` followed by `node dist/server/entry.mjs` from `frontend/`.

## Testing

In a checkout containing the tutor tests, run the focused suite from the root. These tests cover prompt construction, conversation behavior, and HTTP controller behavior without requiring a live model response.

```sh
./mvnw -Dtest=TutorPromptBuilderTest,TutorServiceTest,TutorControllerTest test
```

If Mockito cannot attach to the JVM, load the resolved Mockito Core JAR explicitly as a Java agent through Maven Surefire’s `argLine`.

Other development tests cover problem evaluation, Judge0 integration logic, authentication, recovery, and account settings. Use a disposable database. Review environment-dependent tests and exclude the local token-generation helper before a broader run.

```sh
./mvnw -Dtest='!GenerateRealTestTokenTest' test
```

For a focused browser check, run from `frontend/` after installing dependencies.

```sh
npx playwright install chromium
npm run test:e2e -- client-tools/base64-encoder-decoder-seo.spec.ts
```

The npm script creates fixtures before launching Playwright. It starts or reuses Astro on port 4321. Some learning tests depend on local sessions or live services. Keep traces and authentication state private.

## Proposed roadmap

- Publish a reproducible full-stack checkout with portable test fixtures and mocked provider streams.
- Turn the Java module placeholder into interactive lessons with examples and checkpoints.
- Connect problem verdicts to optional tutor feedback and personalized practice suggestions.
- Add assessments and learning games with keyboard controls and clear feedback.

## Contributing and maintenance

The repository owner maintains BugSnip. Use [GitHub Issues](https://github.com/sahilbhati90/Bugsnip/issues) to discuss changes before opening a pull request. For a learning bug, include a minimal prompt or program, expected behavior, and actual result. Remove account details and tokens. Report sensitive findings privately to the maintainer.

Keep changes focused. Add a regression test, describe the checks you ran, and include sanitized screenshots for interface changes. Document new environment variables in the relevant example file. Never include credentials, browser sessions, or local database exports.
