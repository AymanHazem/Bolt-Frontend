# Bolt Frontend Design System (`DESIGN.md`)

## Direction & Dials

- **Product:** Bolt URL Shortener & QR Code Workspace (wired strictly to Bolt's real Spring Boot endpoints: `POST /urls`, `GET /urls/availability`, `GET /urls/me`, `GET /urls/{alias}`, `GET /urls/{alias}/qr`, `DELETE /urls/{alias}`, and `GET /{alias}`).
- **Authentication & Ownership:** Stateless Google Identity Services (`VITE_GOOGLE_CLIENT_ID`) sending `Authorization: Bearer <id_token>` on `POST /urls` (optional ownership), `GET /urls/me?q=&page=&size=` (paged partial alias/URL search for owned links), and `DELETE /urls/{alias}` (owner-only deactivation), with graceful guest fallback when unauthenticated.
- **Real-Time Alias Availability (`useAliasAvailability.ts`):** Custom alias input validates `^[a-zA-Z0-9_-]{3,30}$` locally (`INVALID_FORMAT`) and debounces `GET /urls/availability?alias=` (`AVAILABLE | TAKEN | INVALID_FORMAT`, `350ms`, `cache: 'no-store'`, `AbortController`) so both taken and server-reserved aliases report unified `unavailable` status in the input well (`aria-live="polite"`) and Hero live route preview without exposing internal reserved route names.
- **Visual language:** Permanent Midnight Dark Blue (`#050A18` canvas, `#0A1328` sapphire decks) accented by a subtle electric Bolt-light gleam along deck/viewport edges (`#FFD03B` Bolt Gold + `#38E2FF` Arc Cyan) and a continuous 60fps HTML5 `<canvas>` horizon backdrop.
- **Dial:** `ENERGY 3 / RHYTHM 3 / MOTION 2`
- **Owner Overrides Recorded (`R-37`):**
  - Permanent Midnight Dark-Blue theme (removed Dawn/Midnight theme toggle).
  - Continuous horizon canvas motion (removed Pause/Play motion button).

## Palette Tokens (`src/styles/tokens.css`)

| Token | Hex / Value | Role |
|---|---|---|
| `--bg-night` | `#050A18` | Deep midnight dark-blue canvas |
| `--bg-deck` / `--bg-deck-glass` | `#0A1328` / `rgba(10,19,40,0.86)` | Sapphire deck chassis |
| `--bg-elevated` | `#112040` | Hover rows & prefix wells |
| `--bg-inset` | `#060D1D` | Recessed input wells & output strip |
| `--wire` / `--wire-strong` | `#192D54` / `#2A4985` | Sapphire wire borders |
| `--ink` / `--ink-secondary` / `--ink-muted` | `#F3F7FF` / `#B0C0DE` / `#8499BF` | Primary, secondary, muted text (WCAG AA+) |
| `--solar` | `#FFD03B` | Bolt-light edge gleam, short URL links, focus ring, primary CTA |
| `--laser` | `#38E2FF` | Active TTL rail, permanent badges, rocker switch, copy state |
| `--rose` / `--rose-solid` | `#FF5C8A` / `#D4225A` | Validation errors & destructive deactivation |
| `--cta-gradient` | `135deg, #FFE169 -> #FFC426 -> #FF9914` | Primary `Shorten` CTA with `#050A18` dark ink |

## Typography

- **Display & Headings:** `Unbounded` (500, 600, 700, 800), `-0.03em` tracking.
- **UI & Body:** `Hanken Grotesk` (400, 500, 600, 700).
- **Data, URLs, Aliases & Endpoints:** `Azeret Mono` (400, 500, 600) with `tabular-nums`.

## Motion, Depth & Edge Gleam

- **Bolt-Light Edge Gleam (`.deck-chassis::after`):** Masked 1px diagonal specular border gradient (`rgba(255,208,59,0.34)` + `rgba(56,226,255,0.14)`) paired with soft inset top-edge luminance and pointer-reactive hover spotlight.
- **Continuous Horizon Canvas (`SynthHorizon.tsx`):** Deep dark-blue sky, twinkling silver/gold stars, sliced Bolt-gold horizon sun, and continuously advancing electric cyan perspective grid.
- **Tactile Controls:** Rocker switch backed by permanently clipped `.sr-control` input (no native checkbox leak on focus/active), segmented TTL rail, diagonal light-sheen CTA hover, smooth `grid-template-rows` QR drawer reveal, and `.mint-flash` light sweep.
