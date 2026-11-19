---
version: 1.0.0
name: Bugsnip Design System
description: Dark-first, high-density developer product design system for Bugsnip — uniting neutral near-black surfaces and restrained single-accent discipline (Supabase), crisp typography, hairline borders, and minimal elevation (Vercel), and dense monospace-annotated tables (LeetCode). Built CSS-variable-first for future light-mode support.

colors:
  # Dark palette defaults (canonical; mapped via CSS variables in :root)
  canvas: "#0a0a0a"                # --color-canvas: main page background
  surface: "#111111"               # --color-surface: cards, navbars, footers, panels
  surface-raised: "#171717"        # --color-surface-raised: secondary buttons, dropdowns, inputs, hover surfaces
  surface-hover: "#1f1f1f"         # --color-surface-hover: active/hover state for raised controls & table rows
  border: "#262626"                # --color-border: default 1px hairline borders & dividers
  border-strong: "#363636"         # --color-border-strong: interactive hover borders & input borders
  text: "#ededed"                  # --color-text: primary headings & readable copy
  text-muted: "#a1a1a1"            # --color-text-muted: secondary descriptions, nav links, helper copy
  text-subtle: "#6b6b6b"           # --color-text-subtle: decorative delimiters, disabled text, non-essential metadata
  text-subtle-aa: "#7a7a7a"        # --color-text-subtle-aa: subtle readable captions passing >= 4.5:1 AA on #111111

  # Single brand accent — Bugsnip Orange ONLY
  accent: "#ff5722"                # --color-accent: primary buttons, active nav state, focus rings, logo mark
  accent-hover: "#ff7043"          # --color-accent-hover: primary CTA hover
  accent-subtle: "rgba(255, 87, 34, 0.10)" # --color-accent-subtle: active nav tint / subtle focus fill
  on-accent: "#0a0a0a"             # --color-on-accent: ink on solid #ff5722 (6.26:1 AAA; #ffffff is 3.16:1 large/UI only)

  # Muted semantic tokens
  success: "#3fb950"               # --color-success
  success-bg: "rgba(63, 185, 80, 0.10)"   # --color-success-bg
  warning: "#d29922"               # --color-warning
  warning-bg: "rgba(210, 153, 34, 0.10)"  # --color-warning-bg
  error: "#f85149"                 # --color-error
  error-bg: "rgba(248, 81, 73, 0.10)"     # --color-error-bg
  info: "#58a6ff"                  # --color-info
  info-bg: "rgba(88, 166, 255, 0.10)"     # --color-info-bg
  info-border: "rgba(88, 166, 255, 0.28)" # --color-info-border

  # Problem difficulty tokens (text + ~10% fill; never solid bright blocks)
  diff-easy: "#3fb950"             # --color-diff-easy
  diff-easy-bg: "rgba(63, 185, 80, 0.10)"
  diff-medium: "#d29922"           # --color-diff-medium
  diff-medium-bg: "rgba(210, 153, 34, 0.10)"
  diff-hard: "#f85149"             # --color-diff-hard
  diff-hard-bg: "rgba(248, 81, 73, 0.10)"

  # Muted code syntax tokens (non-accent; never use brand orange for code)
  syntax-keyword: "#cf85de"        # --color-syntax-keyword
  syntax-type: "#58a6ff"           # --color-syntax-type
  syntax-string: "#7ee787"         # --color-syntax-string
  syntax-number: "#79c0ff"         # --color-syntax-number
  syntax-comment: "#8b949e"        # --color-syntax-comment
  syntax-punctuation: "#c9d1d9"    # --color-syntax-punctuation

typography:
  display:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: 48px
    fontSizeMobile: 36px
    fontWeight: 600
    lineHeight: 48px
    lineHeightMobile: 40px
    letterSpacing: -2px
  h2:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: -1px
  h3:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.4px
  body-lg:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  caption:
    fontFamily: "Geist, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  mono-label:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.72px
  code:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px

rounded:
  none: 0px
  control: 6px                     # Buttons, inputs, compact controls, small tabs
  card: 8px                        # Standard cards, bento cards, code containers
  panel: 12px                      # Large workspace panels, hero preview container, modals, dropdown panels
  pill: 9999px                     # Small status/difficulty badges & circular avatar button ONLY

spacing:
  # Strictly 4px base grid (multiples of 4 only)
  1: 4px
  2: 8px
  3: 12px
  4: 16px                          # Mobile container gutter
  5: 20px
  6: 24px                          # Desktop container gutter
  8: 32px
  10: 40px
  12: 48px
  16: 64px                         # Mobile section vertical padding
  24: 96px                         # Desktop section vertical padding
  container-max: 1200px

elevation:
  flat: "none"                     # Default surfaces use 1px solid var(--color-border), no box-shadow
  overlay: "0 12px 32px rgba(0, 0, 0, 0.55)" # Dropdowns, command palette, modals ONLY (with 1px solid border)

motion:
  fast: "150ms ease"               # Hover, focus rings, small control states
  standard: "200ms ease"           # Dropdown open/close, modals, drawers
  reduced-motion: "none"           # Honor @media (prefers-reduced-motion: reduce) globally

components:
  nav-bar:
    backgroundColor: "{colors.canvas}" # Or rgba(10,10,10,0.92) with hairline bottom border
    borderBottom: "1px solid {colors.border}"
    height: 64px
    maxWidth: "{spacing.container-max}"
    padding: "0 {spacing.6}"       # 16px mobile
  nav-link:
    textColor: "{colors.text-muted}"
    hoverColor: "{colors.text}"
    activeColor: "{colors.accent}"
    activeBackground: "{colors.accent-subtle}"
    typography: "{typography.body-sm}"
    fontWeight: 500
    height: 36px
    rounded: "{rounded.control}"
  avatar-button:
    width: 36px
    height: 36px
    rounded: "{rounded.pill}"
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    hoverRing: "0 0 0 2px {colors.accent}"
  button-primary:
    backgroundColor: "{colors.accent}"
    hoverBackground: "{colors.accent-hover}"
    textColor: "{colors.on-accent}"
    fontWeight: 500
    height: 36px                   # 32px sm / 44px lg
    padding: "0 {spacing.4}"
    rounded: "{rounded.control}"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    hoverBackground: "{colors.surface-hover}"
    border: "1px solid {colors.border}"
    textColor: "{colors.text}"
    fontWeight: 500
    height: 36px
    padding: "0 {spacing.4}"
    rounded: "{rounded.control}"
  button-ghost:
    backgroundColor: "transparent"
    hoverBackground: "{colors.surface-raised}"
    textColor: "{colors.text-muted}"
    hoverTextColor: "{colors.text}"
    fontWeight: 500
    height: 36px
    padding: "0 {spacing.3}"
    rounded: "{rounded.control}"
  form-input:
    backgroundColor: "{colors.surface}"
    border: "1px solid {colors.border}"
    hoverBorder: "1px solid {colors.border-strong}"
    focusOutline: "2px solid {colors.accent}"
    textColor: "{colors.text}"
    placeholderColor: "{colors.text-subtle-aa}"
    height: 36px                   # 32px sm / 44px lg
    padding: "0 {spacing.3}"
    rounded: "{rounded.control}"
  card:
    backgroundColor: "{colors.surface}"
    border: "1px solid {colors.border}"
    hoverBorder: "1px solid {colors.border-strong}"
    padding: "{spacing.6}"
    rounded: "{rounded.card}"
    shadow: "{elevation.flat}"
  panel:
    backgroundColor: "{colors.surface}"
    border: "1px solid {colors.border}"
    padding: "{spacing.6}"
    rounded: "{rounded.panel}"
    shadow: "{elevation.flat}"
  dropdown-panel:
    backgroundColor: "{colors.surface-raised}"
    border: "1px solid {colors.border}"
    padding: "{spacing.2}"
    rounded: "{rounded.panel}"
    shadow: "{elevation.overlay}"
  badge-status:
    padding: "2px {spacing.2}"
    rounded: "{rounded.pill}"
    typography: "{typography.caption}"
    fontWeight: 500
  data-table:
    backgroundColor: "{colors.surface}"
    headerBackground: "{colors.surface-raised}"
    headerTypography: "{typography.mono-label}"
    headerColor: "{colors.text-muted}"
    rowHeight: 44px
    rowHoverBackground: "{colors.surface-hover}"
    rowBorder: "1px solid {colors.border}"
    rounded: "{rounded.panel}"
  footer:
    backgroundColor: "{colors.canvas}"
    borderTop: "1px solid {colors.border}"
    padding: "{spacing.16} 0 {spacing.8} 0"
---

## Overview

Bugsnip is a dark-first developer toolkit and coding practice workspace. The visual system draws three specific lessons from industry-standard developer software without cloning any of them:

1. **Vercel** — strict typographic hierarchy (`Geist` + `Geist Mono`), negative display tracking, 1px hairline borders instead of heavy shadows, and disciplined whitespace on a `4px` grid.
2. **Supabase** — neutral near-black architectural layers (`#0a0a0a` -> `#111111` -> `#171717`), calm high-density surfaces, and one restrained accent (`#ff5722`) kept strictly to interactive priority points.
3. **LeetCode** — dense, scannable algorithmic problem tables (`44px` rows, mono headers, muted difficulty washes) engineered for daily engineering use.

Everything decorative that previously made Bugsnip feel like a template — background grid lines, blurred radial glows, multi-color gradients, top hero pill badges, glassmorphism blur cards, colored category banners, and glowing icon tiles — is removed permanently.

**Key Characteristics:**
- Neutral dark layering (`#0a0a0a`, `#111111`, `#171717`) framed by `#262626` `1px` borders.
- Single Bugsnip orange accent (`#ff5722`) reserved solely for primary buttons, active navigation state, focus rings, and the `<Bug />` logo mark.
- Self-hosted `Geist` (`400 / 500 / 600`) for prose/headings and `Geist Mono` (`400 / 500`) for technical labels, tags, shortcuts, code, and table headers.
- Borders handle elevation; only dropdowns, command palettes, and modals carry a subtle shadow.
- Left-aligned asymmetrical hero with a live tool/tutor workspace preview instead of centered brochure copy.

---

## Colors

### CSS Variables Architecture (Dark-First, Light-Ready)

All UI colors must be consumed through CSS custom properties defined in `src/styles/global.css`. Component files must never hardcode slate/navy hex codes (`#060b17`, `#0b1329`, `#0d162a`). Keeping tokens inside semantic `:root` variables lets a `[data-theme="light"]` override be introduced later without touching component templates.

```css
:root {
  color-scheme: dark;

  --color-canvas: #0a0a0a;
  --color-surface: #111111;
  --color-surface-raised: #171717;
  --color-surface-hover: #1f1f1f;
  --color-border: #262626;
  --color-border-strong: #363636;

  --color-text: #ededed;
  --color-text-muted: #a1a1a1;
  --color-text-subtle: #6b6b6b;
  --color-text-subtle-aa: #7a7a7a;

  --color-accent: #ff5722;
  --color-accent-hover: #ff7043;
  --color-accent-subtle: rgba(255, 87, 34, 0.10);
  --color-on-accent: #0a0a0a;

  --color-success: #3fb950;
  --color-success-bg: rgba(63, 185, 80, 0.10);
  --color-warning: #d29922;
  --color-warning-bg: rgba(210, 153, 34, 0.10);
  --color-error: #f85149;
  --color-error-bg: rgba(248, 81, 73, 0.10);
  --color-info: #58a6ff;
  --color-info-bg: rgba(88, 166, 255, 0.10);

  --color-diff-easy: var(--color-success);
  --color-diff-easy-bg: var(--color-success-bg);
  --color-diff-medium: var(--color-warning);
  --color-diff-medium-bg: var(--color-warning-bg);
  --color-diff-hard: var(--color-error);
  --color-diff-hard-bg: var(--color-error-bg);
}

/* Reserved future light theme hook */
[data-theme="light"] {
  color-scheme: light;
  --color-canvas: #ffffff;
  --color-surface: #fafafa;
  --color-surface-raised: #f4f4f5;
  --color-surface-hover: #eaeaea;
  --color-border: #e5e5e5;
  --color-border-strong: #d4d4d4;
  --color-text: #171717;
  --color-text-muted: #525252;
  --color-text-subtle: #737373;
  --color-text-subtle-aa: #595959;
  --color-on-accent: #0a0a0a;
}
```

### Brand & Accent

- **Bugsnip Orange (`--color-accent`: `#ff5722`)**: Permitted ONLY in four places:
  1. Primary CTA button fill (`button-primary`, `Log in` action).
  2. Active navigation link indicator (`Home`, `News`, `Pricing`, `Tools`, `Problems` active state).
  3. Keyboard `:focus-visible` outlines / focus rings.
  4. The `<Bug />` brand icon and circular avatar default surface.
- **Hover (`--color-accent-hover`: `#ff7043`)**: Hover state for solid primary CTAs and the circular avatar trigger.
- **AA Text Contrast on Solid Orange (`--color-on-accent`: `#0a0a0a`)**: Pure white `#ffffff` over `#ff5722` yields `3.16:1` (fails WCAG AA `4.5:1` for normal body/button text); `#0a0a0a` yields `6.26:1` (passes AAA). Use `#0a0a0a` label text on solid `--color-accent` buttons/avatars for AA compliance, or reserve white only where large display weight exceeds `3:1`.

### Surfaces & Borders

| Token | Hex | Role |
|---|---|---|
| `--color-canvas` | `#0a0a0a` | Base page background and footer ground. |
| `--color-surface` | `#111111` | Default cards, panels, hero live preview shell, data table surface, header ground. |
| `--color-surface-raised` | `#171717` | Secondary buttons, form inputs, dropdown menus, table headers, active tabs. |
| `--color-surface-hover` | `#1f1f1f` | Interactive hover fill on secondary controls, list items, and table rows. |
| `--color-border` | `#262626` | Default `1px solid` border on every card, panel, input, divider, and table row. |
| `--color-border-strong` | `#363636` | Hover/focus border progression on cards and inputs. |

### Text

| Token | Hex | Contrast on `#111111` | Usage |
|---|---|---|---|
| `--color-text` | `#ededed` | `16.1:1` (AAA) | Headings, primary prose, active item labels, table titles. |
| `--color-text-muted` | `#a1a1a1` | `7.0:1` (AA+) | Descriptions, inactive nav links, mono table column headers, footer links. |
| `--color-text-subtle` | `#6b6b6b` | `3.5:1` (non-AA) | Disabled states, decorative separators (`/`), inactive shortcut delimiters ONLY. |
| `--color-text-subtle-aa` | `#7a7a7a` | `4.5:1` (AA) | Readable placeholders and helper timestamps requiring WCAG AA `4.5:1`. |

> **Accessibility adjustment rationale:** `#6b6b6b` measures `3.54:1` on `#111111` (`3.72:1` on `#0a0a0a`), which falls below the `4.5:1` WCAG AA floor for normal small copy. We keep `--color-text-subtle: #6b6b6b` strictly for disabled text and non-essential dividers, and pair it with `--color-text-muted` (`#a1a1a1`) or `--color-text-subtle-aa` (`#7a7a7a`) anywhere copy must remain legibly readable.

### Semantic & Difficulty Tokens

- **Status washes**: Always combine `--color-*` foreground text with `--color-*-bg` (`10%` opacity fill) and no bright saturated solid fill:
  - Success (`#3fb950` on `rgba(63, 185, 80, 0.10)`): Solved status, `Accepted`, `0 server uploads`.
  - Warning (`#d29922` on `rgba(210, 153, 34, 0.10)`): Pending / warning states, `Server-side` notices.
  - Error (`#f85149` on `rgba(248, 81, 73, 0.10)`): Destructive `Logout`, validation errors, `Wrong Answer`.
  - Info (`#58a6ff` on `rgba(88, 166, 255, 0.10)`): Informational inline notes.
- **Problem Difficulty (`Easy` / `Medium` / `Hard`)**: Muted text color + `10%` opacity tinted pill (`padding: 2px 8px`, `12px` font-weight `500`), never solid saturated blocks.

---

## Typography

### Font Family & Self-Hosted Loading

Two fonts carry the entire application, loaded **self-hosted** from `/public/fonts/*.woff2` via `@font-face` rules with `font-display: swap` (removing all external Google Fonts `<link>` dependencies across `Layout.astro` and `BaseLayout.astro`):

1. **`Geist`** (`--font-sans`): Used for headings, body text, buttons, navigation, and form inputs. Working weights: **400, 500, 600 ONLY**. Weights `300`, `700`, and `800` are banned.
2. **`Geist Mono`** (`--font-mono`): Used for micro labels, shortcut badges (`Cmd K`), tags, difficulty/status metadata, code panels, and table column headers. Working weights: **400, 500 ONLY**.

### Hierarchy

| Role | Font | Size / Line Height | Weight | Tracking | Notes |
|---|---|---|---|---|---|
| `display` (Desktop) | Geist | `48px / 48px` | `600` | `-2px` | Hero `h1`, sentence-case. |
| `display` (Mobile `< 640px`) | Geist | `36px / 40px` | `600` | `-1.5px` | Mobile hero `h1`, sentence-case. |
| `h2` | Geist | `32px / 40px` | `600` | `-1px` | Major section headings, sentence-case. |
| `h3` | Geist | `20px / 28px` | `600` | `-0.4px` | Bento card groups, feature blocks, modals. |
| `body-lg` | Geist | `18px / 28px` | `400` | `0px` | Hero supporting lead and section intro. |
| `body` | Geist | `16px / 24px` | `400` (`500` strong) | `0px` | Standard prose. |
| `body-sm` | Geist | `14px / 20px` | `400` (`500` CTA/nav) | `0px` | Card copy, nav links, button labels, table rows. |
| `caption` | Geist | `12px / 16px` | `400` (`500` badge) | `0px` | Helper hints, footer copyright, badges. |
| `mono-label` | Geist Mono | `12px / 16px` | `500` | `+0.06em` | Section tags, tool input/output headers, `th` headers (ONLY context where uppercase is permitted). |
| `code` | Geist Mono | `13px / 20px` | `400` | `0px` | Editors, tool payloads, CLI/code previews. |

### Principles
- **Sentence-case headings everywhere.** Never render headings (`h1`, `h2`, `h3`, `h4`) in `uppercase`.
- **Uppercase reserved strictly for `mono-label`** (`12px` Geist Mono headers/tags).
- **600 weight cap.** Never promote `Geist` to `font-bold` (`700`) or `font-extrabold` (`800`). Calm weight discipline makes the typography read like developer tooling rather than ad copy.

---

## Layout

### Spacing System (Strictly `4px` Multiples)

Only values divisible by `4px` are valid: `4`, `8`, `12`, `16`, `20`, `24`, `32`, `40`, `48`, `64`, `96`. Non-grid values (`10px`, `14px`, `18px`) are disallowed.

| Context | Desktop (`>= 1024px`) | Mobile (`< 1024px`) |
|---|---|---|
| Container max-width | `1200px` | `100%` |
| Horizontal container gutter | `24px` (`px-6`) | `16px` (`px-4`) |
| Section vertical padding | `96px` (`py-24`) | `64px` (`py-16`) |
| Grid / bento gap | `16px` – `24px` (`gap-4` / `gap-6`) | `16px` (`gap-4`) |
| Standard card internal padding | `24px` (`p-6`) | `20px` (`p-5`) |
| Compact tool panel padding | `16px` (`p-4`) | `16px` (`p-4`) |

### Alignment & Page Rhythm

- Sections on the marketing homepage use **left-aligned structural headers** (`mono-label` eyebrow + `h2` + concise `body-lg`/`body` description on max 2 lines) rather than centered-everything symmetry.
- `1200px` becomes the single canonical container width across BOTH marketing pages (`Layout.astro`) and workspace/problem pages (`BaseLayout.astro`), unifying the navigation grid and footer alignment.

---

## Shapes & Elevation

### Border Radius Scale (No Pill Buttons)

| Element Type | Radius | Token |
|---|---|---|
| Buttons, text inputs, filters, search trigger, tab triggers | `6px` | `--radius-control` |
| Tool cards, bento grid cards, category panels, stat blocks | `8px` | `--radius-card` |
| Large panels, hero demo shell, modals, dropdown panels, table shell | `12px` | `--radius-panel` |
| **Small status/difficulty badges & circular avatar ONLY** | `9999px` (`rounded-full`) | `--radius-pill` |

Pill-shaped CTAs (`rounded-full` buttons, filter pills, announcement pill banners, category pills) are forbidden outside compact `<= 24px` status/difficulty badges and the `36px` circular navbar avatar.

### Elevation: Hairline Borders First

- **Default depth**: `1px solid var(--color-border)` (`#262626`). No `box-shadow`, no `backdrop-blur` glassmorphism on cards, no hover `-translate-y` bounce or glow halos.
- **Hover depth**: Step border cleanly from `--color-border` (`#262626`) to `--color-border-strong` (`#363636`), and surface from `--color-surface` to `--color-surface-raised` (`#171717`).
- **Floating overlays ONLY** (dropdown menus, `Cmd+K` command palette, dialogs): `1px solid var(--color-border)` + single restrained shadow `0 12px 32px rgba(0, 0, 0, 0.55)`.

---

## Icons & Brand Mark

- **Lucide only**: Every UI icon uses `lucide-astro` or `lucide-react` with `strokeWidth={1.5}` cleanly enforced. Replace all legacy raw inline `<svg>` UI icons (including `#bugsnip-navbar` logo icon, problems search SVG, and auth form field icons; third-party OAuth provider marks Google/GitHub remain intact).
- **Sizes**:
  - `16px`: inline text, buttons, inputs, dropdown items, tool metadata.
  - `20px`: navbar controls, bento cards, feature cards.
- **Color rule**: Icons default to `--color-text-muted` (`#a1a1a1`) and brighten to `--color-text` (`#ededed`) on parent hover/focus.
- **Zero colored icon tiles**: Never wrap icons inside tinted squares (`bg-[#FF5722]/15 border-[#FF5722]/30`), circles, or glowing containers. Render the crisp icon directly (or with a plain `32px` neutral `--color-surface-raised` + `--color-border` frame only if layout requires alignment).

---

## Motion

- **Timing**: `150ms ease` for button hover, border shifts, focus transitions, and row hover; `200ms ease` for dropdowns, modals, and drawers.
- **No decorative or looping animations**: Remove `animate-pulse` on server-status dots/badges, blurred ambient spotlights, and hover zoom/glow loops (only structural skeleton placeholders during unknown loading states may pulse gently, paused under reduced motion).
- **Accessibility**: Wrap transition rules with `@media (prefers-reduced-motion: reduce)` turning transitions/animations off cleanly.

---

## Components

### 1. Navbar & Avatar Dropdown

- Sticky header on `--color-canvas` (`rgba(10, 10, 10, 0.92)` with subtle hairline `border-b` `--color-border`), height `64px`, `1200px` max container (`24px` desktop / `16px` mobile gutter).
- **Left**: `<Logo />` (`#ff5722` Lucide `<Bug size={20} strokeWidth={1.75} />` without glow halo + `Geist` weight `600` wordmark).
- **Center**: `Home`, `News`, `Pricing`, `Tools` click dropdown (`6px` radius links, default `--color-text-muted`, hover `--color-text`, active `--color-accent` text + `--color-accent-subtle` fill, `height: 36px`). `Tools` dropdown uses `--color-surface-raised` (`#171717`), `--color-border`, `12px` radius, overlay shadow, plain Lucide icons (`20px`, `stroke 1.5`, `#a1a1a1`) without colored tiles.
- **Right (`#common-nav-right-group`)**: Grouped flex container (`gap: 12px`, vertically centered `36px` height) with:
  - `#nav-search-btn`: `36px` height (`h-9`), `6px` radius, `--color-surface` fill, `--color-border`, `Cmd/Ctrl K` mono hint (`w-9` icon button on `< 1024px`).
  - Auth slot (`h-9`): `36px` circular avatar (`#common-nav-user-btn`) with `#ff5722` accent fill or profile picture + dark dropdown panel (`#user-menu-dropdown`, `12px` radius, `--color-surface-raised`, `--color-border`, single overlay shadow), OR `Log in` button (`36px` height, `6px` radius, primary accent fill) when logged out.
- All existing 3-state auth, `bugsnip_auth_hint`, `Cmd/Ctrl+K` modal, and account dropdown interactions stay functionally unchanged.

### 2. Buttons

| Variant | Fill | Border | Text | Radius | Height |
|---|---|---|---|---|---|
| `primary` | `--color-accent` (`hover: --color-accent-hover`) | `1px solid transparent` | `--color-on-accent` (`#0a0a0a`) | `6px` | `32 / 36 / 44px` |
| `secondary` | `--color-surface-raised` (`hover: --color-surface-hover`) | `1px solid --color-border` | `--color-text` | `6px` | `32 / 36 / 44px` |
| `ghost` | `transparent` (`hover: --color-surface-raised`) | `1px solid transparent` | `--color-text-muted` (`hover: --color-text`) | `6px` | `32 / 36 / 44px` |

- Default button height is `36px`, small/toolbar controls `32px`, hero/form submit controls `44px`.
- Every button and focusable link exposes `:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }`.

### 3. Hero Split Layout (Homepage)

- **Left column (6 cols)**:
  - No pill badge, no orange headline glow, no centered stack.
  - Small `mono-label` eyebrow (`CLIENT-SIDE WORKSPACE · ZERO UPLOADS`).
  - `h1` (`display`: `48px` desktop / `36px` mobile, weight `600`, `-2px` tracking, sentence-case).
  - Plain human lead paragraph (`body-lg`, `--color-text-muted`).
  - Action row: `primary` CTA (`Browse 46 tools` / open search, `44px` height, `6px` radius) + `secondary` CTA (`Coding problems ->`, `44px` height, `6px` radius) + quiet keyboard hint `Press Cmd+K to jump anywhere` in `mono-label`.
- **Right column (6 cols)**:
  - Compact interactive live preview panel (`12px` radius, `--color-surface`, `1px solid --color-border`), featuring clean segmented tab switch between a live **JSON Formatter** demo and an interactive **AI Tutor** code-hint preview, rendered in `Geist Mono` `13px`.

### 4. Bento Tools Grid & Directory

- Replaces `PopularTools.astro` (uniform colored cards) and `ToolsDirectory.astro` (4 rainbow-banner columns) with a cohesive hairline bento system:
  - Category filter tabs (`All`, `Dev Suite`, `Student Tools`, `Media Tools`, `AI Tools`) rendered as `6px`-radius segmented controls + inline `Cmd+K` search shortcut.
  - **Featured popular tools** occupy larger `2-column` bento tiles with clean live/sample output snippets or capability callouts, plain `20px` grey Lucide icons (`stroke 1.5`), and a single hover border highlight (`--color-border-strong`) with arrow nudge (`->`).
  - Supporting suite directory uses calm `--color-surface` containers divided cleanly by `1px solid --color-border` lines — zero saturated header banners, zero bullet color dots, zero blur blobs.

### 5. Problems Table (`/problems`)

- `1200px` centered container, clean left-aligned header (`h1` `Coding Problems` + factual count metadata in `mono-label` without emoji greetings or glowing stat cards).
- Dense toolbar (`height: 36px` search input + `6px` radius rectangular difficulty filter buttons `All / Easy / Medium / Hard`, no pill filters).
- Full-width hairline table (`12px` radius shell, `--color-surface`, `1px solid --color-border`):
  - Header row: `--color-surface-raised`, `mono-label` uppercase column titles (`#`, `TITLE`, `TAGS`, `DIFFICULTY`, `STATUS`, `ACTION`).
  - Data rows: fixed **`44px` row height**, `1px solid --color-border` row separators, `--color-surface-hover` hover background.
  - Difficulty cell: muted colored badge (`Easy` `--color-diff-easy`, `Medium` `--color-diff-medium`, `Hard` `--color-diff-hard`) on `10%` opacity background.
  - Tags cell: neutral `--color-surface-raised` `6px` monospace tags.
  - Status column: subtle `Solved` / `Attempted` / `—` indicator ready for user progress without clutter.

### 6. Tool Workspace Shell (`/{category}/{slug}`)

- Standardized breadcrumb + left-aligned header (`h1` at `32px / 40px` `h2` scale or `24px`, concise `body-sm` description, neutral `100% browser` mono badge without emerald glow).
- Two-column (`1fr / 1fr` on `>= 1024px`) input/output panels (`12px` radius, `--color-surface`, `1px solid --color-border`), each headed by a `mono-label` bar (`INPUT`, `OUTPUT`, byte/character metrics, and `32px` `secondary` copy/download/clear controls).
- Consistent **empty** (clean monospace drop/paste prompt), **loading** (inline subtle status bar, zero bouncing spinner cards), and **error** (`--color-error` text on `--color-error-bg` hairline banner) states.

### 7. Footer

- Flat `--color-canvas` background (`border-t` `--color-border`), `1200px` container.
- Brand column + `Company`, `Legal`, and `Suites` columns with `mono-label` column titles and uniform `--color-text-muted` -> `--color-text` link hovers (remove per-category rainbow hover links).
- Bottom copyright bar with plain build attribution; drop promotional fluff badges (`Multi-Page Application (MPA) Architecture`).

---

## Copy & Voice Rules

Every headline, label, and description on Bugsnip must sound like an engineer explaining what a tool actually does:

- **Be concrete and factual**: name exact capabilities, runtimes, and constraints (`46 browser tools` [or verified catalog count], `runs locally via WebAssembly and Web APIs`, `files never leave your browser`, `built for BTech coursework and interview prep`).
- **Sentence-case headings**: never capitalize every word (`Every Web Utility Tool...`) or use marketing hype headlines.
- **Banned vocabulary**: NEVER write `"blazing fast"`, `"supercharge"`, `"all-in-one"`, `"seamless"`, `"unlock"`, `"revolutionary"`, `"next evolution"`, `"premier platform"`, or `"cutting-edge"`.
- **No decorative exclamation marks** in headings or UI labels.

---

## Explicit Removals

The following legacy patterns are retired and must not appear in new or refactored templates:

1. Grid background textures (`.bg-grid-lines`, `.bg-grid-hero`, `.base-bg-grid`).
2. Radial spotlight / blur glow divs (`.orange-glow`, `.green-glow-sm`, corner card blur circles).
3. Gradients on backgrounds, buttons (`.auth-submit-btn` gradient), or suite banners.
4. Hero top pill badge (`"62 utilities · zero servers"`).
5. Colored icon container boxes (`w-10 h-10 rounded-xl bg-[#FF5722]/15`).
6. Centered-everything hero and section header blocks (`text-center max-w-4xl mx-auto`).
7. Glassmorphism blur cards (`.glass-card`, `.glass-panel`) and hover lift transforms (`translateY(-2px)`).
8. Pill-shaped CTAs or filter pills (`rounded-full` buttons).

---

## Do's and Don'ts

### Do
- Use CSS custom properties (`var(--color-*)`) everywhere so dark and future light themes share one token contract.
- Keep `90%+` of the viewport neutral (`#0a0a0a`, `#111111`, `#171717`, `#262626`).
- Reserve `#ff5722` strictly for primary CTAs, active nav items, focus rings, and the brand logo mark.
- Keep spacing on multiples of `4px` and container max-width at `1200px`.
- Use `Geist` (`400 / 500 / 600`) for copy/headings and `Geist Mono` (`400 / 500`) for technical labels, shortcuts, code, and table headers.
- Use Lucide icons at `16px` / `20px` (`strokeWidth={1.5}`) in muted grey `#a1a1a1`.
- Write direct, factual copy verified against real tool routes and behavior.

### Don't
- Don't add decorative shadows to cards — rely on `1px solid var(--color-border)`.
- Don't use pill-shaped buttons (`rounded-full`) for CTAs, quick filters, or difficulty filters (reserve `9999px` strictly for compact badges and the `36px` circular avatar).
- Don't use `font-bold` (`700`) or `font-extrabold` (`800`) headings.
- Don't use grid textures, blur spotlights, gradients, or colored category icon tiles anywhere.
- Don't re-introduce banned buzzwords (`blazing fast`, `supercharge`, `all-in-one`, `seamless`, `unlock`, `revolutionary`).
- Don't touch auth flows, backend Java APIs, Judge0 integration, avatar dropdown logic, or browser-side tool algorithms when applying styling updates.
