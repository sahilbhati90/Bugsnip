# Server Tools Architecture & Guidelines

This directory contains all server-side tools, processing services, helpers, frontend components, and API client libraries integrated into Astro SSR mode.

## Directory Structure

```
server-tools/
├── services/     # Processing logic per tool (e.g. pdfToMarkdown.service.js using pdf-lib, sharp, etc.)
├── utils/        # Shared server helpers (e.g. temp file cleanup, file validation, error formatting)
├── components/   # Astro UI components for tool interfaces (e.g. PdfToMarkdown.astro)
├── lib/          # Frontend-side API client functions calling /api endpoints
├── tmp/          # Gitignored temporary scratch space for uploaded/processed files
└── README.md     # Architecture documentation and implementation guidelines
```

---

## Tool Implementation Pattern

For every tool added to the project, strictly follow this modular pattern:

### 1. Service (`server-tools/services/<toolName>.service.js`)
- Contains 100% of the actual processing logic (file parsing, conversions, CLI library calls like ghostscript, ffmpeg, sharp, etc.).
- Must handle clean file cleanup using `server-tools/utils/` when temporary files are used.

### 2. Thin API Endpoint Route (`src/pages/api/<tool-path>.js` or `.ts`)
- Physical location required by Astro file-based routing: `src/pages/api/`
- **Constraint**: Must remain as thin wiring only.
- Parses request body / FormData, calls `server-tools/services/<toolName>.service.js`, and returns JSON or File responses with proper status codes.

### 3. Real UI Component (`server-tools/components/<ToolName>.astro`)
- Contains full interactive UI, file upload dropzones, option controls, and result previews.

### 4. Tool Page Route (`src/pages/<category>/<tool-slug>.astro`)
- Physical location required by Bugsnip 3-section URL architecture:
  - Developer Tools: `src/pages/dev/<tool-slug>.astro` (URL: `/dev/<tool-slug>`)
  - Student Tools: `src/pages/student/<tool-slug>.astro` (URL: `/student/<tool-slug>`)
  - Media Tools: `src/pages/media/<tool-slug>.astro` (URL: `/media/<tool-slug>`)
- **CRITICAL**: Never create routes under `src/pages/tools/` or directly under root `src/pages/`. Only `/dev/`, `/student/`, and `/media/` are valid tool prefixes.
- **Constraint**: Page routes import and render `<ToolName />` from `server-tools/components/`, and include Layout, breadcrumb schema, FAQ schema, and contextual related tool links.

### 5. Frontend API Caller (`server-tools/lib/<toolName>.js`)
- Client-side utility functions used by UI components to make `fetch` requests to `/api/<tool-path>`.

---

## Important Rules

1. **Strict 3-Section URL Architecture**: Every tool must live exclusively at `/dev/<slug>`, `/student/<slug>`, or `/media/<slug>`. Generic `/tools/` routes or sectionless root routes are prohibited.
2. **No Scattered Logic**: Do not place business logic, processing code, or helpers inside `src/pages/api/` or page routes.
3. **Temporary Files**: All scratch work must use `server-tools/tmp/`, and scratch files must be cleaned up in `finally` blocks after processing completes.
