# Bolt Frontend Design System (`DESIGN.md`)

## Direction & Dials

- **Product:** Bolt URL Shortener & QR Code Workspace (wired strictly to Bolt's real Spring Boot endpoints: `POST /urls`, `GET /urls/me`, `GET /urls/{alias}`, `GET /urls/{alias}/qr`, `DELETE /urls/{alias}`, and `GET /{alias}`).
- **Authentication & Ownership:** Stateless Google Identity Services (`VITE_GOOGLE_CLIENT_ID`) sending `Authorization: Bearer <id_token>` on `POST /urls` (optional ownership), `GET /urls/me?q=&page=&size=` (paged/searchable owned links), and `DELETE /urls/{alias}` (owner-only deactivation), with graceful guest fallback when unauthenticated or unconfigured.
- **Surface mode:** Operate (fast working URL shortener, alias inspector, and local link vault wrapped in a committed Synthwave visual world).
- **Visual language:** Atmospheric Synthwave Hardware Deck featuring a live 60fps HTML5 `<canvas>` horizon backdrop (sliced sun, twilight sky, receding perspective grid, with pause/play control and `prefers-reduced-motion` fallback), pointer-reactive chassis lighting, sunset gradient CTA, and Dawn Light mode toggle.
- **Dial:** `ENERGY 3 / RHYTHM 3 / MOTION 2`

## Palette Tokens (`src/styles/tokens.css`)

All foreground/background pairings meet WCAG AA (>= 4.5:1 normal text, >= 3:1 large text and UI boundaries).

### Dark Synthwave (Default)

| Token | Hex / Value | Role |
|---|---|---|
| `--bg-night` | `#07060D` | Deep midnight canvas |
| `--bg-deck` / `--bg-deck-glass` | `#0F0D19` / `rgba(15,13,25,0.84)` | Sculpted deck chassis |
| `--bg-elevated` | `#181529` | Hover rows & prefix wells |
| `--bg-inset` | `#090811` | Recessed input wells & output strip |
| `--wire` / `--wire-strong` | `#26213D` / `#3E3660` | Structural borders & hover rim |
| `--ink` / `--ink-secondary` / `--ink-muted` | `#F7F4FF` / `#BBB4D1` / `#948CB0` | Primary, secondary, muted text |
| `--solar` | `#FFB830` | Short URL links, focus ring, live preview accent |
| `--laser` | `#2EE6D6` | Active TTL rail, `301 Permanent` badges, rocker switch, copy state |
| `--rose` / `--rose-solid` | `#FF558C` / `#D61F5E` | Validation errors & destructive deactivation |
| `--cta-gradient` | `135deg, #FFC446 -> #FF9A2E -> #FF577F` | Primary `Shorten` CTA with `#090811` dark ink |

### Dawn Light (`[data-theme="light"]`)

| Token | Hex / Value | Role |
|---|---|---|
| `--bg-night` | `#F7F2EA` | Warm sunrise paper canvas |
| `--bg-deck` | `#FFFFFF` | Elevated crisp deck surface |
| `--bg-elevated` / `--bg-inset` | `#F2EBE0` / `#F6F1E8` | Hover & recessed input wells |
| `--wire` / `--wire-strong` | `#DFD6C7` / `#C0B4A0` | Structural borders |
| `--ink` / `--ink-secondary` / `--ink-muted` | `#161322` / `#48425C` / `#655E7A` | High-contrast daylight ink |
| `--solar` / `--laser` / `--rose` | `#A65900` / `#0B726A` / `#BF1A54` | WCAG AA daylight triad |

## Typography

- **Display & Headings:** `Unbounded` (500, 600, 700, 800), `-0.03em` tracking. Wide geometric modern display character that avoids generic SaaS sans monotony.
- **UI & Body:** `Hanken Grotesk` (400, 500, 600, 700). Crisp, legible modern grotesk across inputs, buttons, and descriptions.
- **Data, URLs, Aliases & Endpoints:** `Azeret Mono` (400, 500, 600) with `tabular-nums`. Used strictly for literal URLs, aliases, endpoints, character counters, and timestamps.

## Motion, Depth & Visual Signature

- **Animated Synthwave Horizon Canvas (`SynthHorizon.tsx`):** Renders twilight gradient sky, subtle twinkling stars (dark mode), sliced glowing horizon sun, and smoothly advancing exponential perspective grid. Includes a header Pause/Play toggle, auto-pauses on hidden tabs (`visibilitychange`), and renders a static frame under `prefers-reduced-motion: reduce`.
- **Pointer-reactive Deck Chassis (`Card.tsx`):** Tracks pointer `--mx`/`--my` coordinates on hover for a subtle warm amber/rose rim spotlight.
- **Tactile Controls:** Animated hardware rocker switch for `?includeQr=true|false`, tactile TTL segmented rail, diagonal light-sheen CTA hover, smooth `grid-template-rows` height reveal for inline QR previews, and one-shot `.mint-flash` light sweep on newly minted links.
- **Asymmetric Workspace Rhythm:** 12-column hero (statement headline + live route blueprint card) -> full-width sculpted Shortener Deck -> asymmetric 5/7 operational split (`Alias Inspector` with quick-inspect chips + `Saved Links Vault` with real character-compression percentages).

## Base Components (`src/components/ui/`)

| Component | Purpose & States |
|---|---|
| `Icons.tsx` | Custom geometric 1.75px-stroke SVG icon set + `SegmentedSun` mark. |
| `Button.tsx` | `primary` (sunset gradient + sheen), `secondary`, `ghost`, `destructive`, `destructive-subtle`; loading, disabled, focus-visible, active press states. |
| `Input.tsx` | Labeled recessed input well with optional prefix, clear button, and deferred `:user-invalid` validation errors. |
| `Card.tsx` | Pointer-reactive `.deck-chassis` container with optional 2px sunset ribbon. |
| `Badge.tsx` | Compact status tags (`teal`, `amber`, `rose`, `neutral`) with tabular numerals. |
| `Modal.tsx` | Native `<dialog>` modal with `showModal()`, `closedby="any"` + Safari fallback, scroll containment, pop-in entrance, Escape close, and `<h1>` title. |
| `Toast.tsx` | Accessible `role="region" aria-label="Notifications"` with `ariaNotify()` + `aria-live="polite"` fallback, pause-on-hover/focus, and modal suppression. |
