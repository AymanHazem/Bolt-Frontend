# Bolt Frontend

React + Vite + TypeScript + Tailwind CSS Synthwave frontend for the [Bolt](https://github.com/AymanHazem/Bolt) URL shortener API, built for standalone deployment on Vercel.

## Features

- **Shorten URLs** (`POST /urls?includeQr=true|false`): random or validated custom aliases (`3-30` chars, blocks reserved aliases), permanent (`301`) or expiring (`1-365` days, `302`), and optional Google Bearer ID token for link ownership.
- **Stateless Google Sign-In & Owned Links** (`GET /urls/me?q=&page=&size=`, `DELETE /urls/{alias}`): sign in via Google Identity Services (`VITE_GOOGLE_CLIENT_ID`) to bind new links to your Google `sub`, search/paginate your active links across devices, and deactivate links you own. Anonymous shortening still works without sign-in.
- **Public Alias Inspector & QR PNG Delivery** (`GET /urls/{alias}`, `GET /urls/{alias}/qr`): inspect any public alias or pasted short URL and preview/download cached `300x300` PNG QR codes.
- **Dual Vault (`My links` + `Browser local`)**: authenticated users view server-synced `GET /urls/me` links alongside browser `localStorage` history.
- **Synthwave Dark & Dawn Light Themes**: animated 60fps `<canvas>` horizon backdrop (with motion pause/play toggle and `prefers-reduced-motion` support), documented in [`DESIGN.md`](./DESIGN.md).

## Local Development

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Set `VITE_API_BASE_URL=http://localhost:8080` and set `VITE_GOOGLE_CLIENT_ID=<your-google-web-client-id>` (matching `GOOGLE_CLIENT_ID` in the Bolt backend `.env`). Leave `VITE_GOOGLE_CLIENT_ID` empty to test anonymous mode only.
2. Start the Bolt Spring Boot backend on `:8080` (`CorsConfig` allows `http://localhost:5173`).
3. Run the frontend:
   ```bash
   npm install
   npm run dev
   ```

## Deploying to Vercel

1. Push this repository to GitHub and import it in Vercel (Framework Preset: **Vite**).
2. Add environment variables in Vercel Project Settings:
   - `VITE_API_BASE_URL` = `https://<your-heroku-app>.herokuapp.com` (no trailing slash)
   - `VITE_GOOGLE_CLIENT_ID` = `<your-google-oauth-web-client-id>` (add your Vercel domain under **Authorized JavaScript origins** in Google Cloud Console)
3. Ensure your Heroku backend has both `GOOGLE_CLIENT_ID` and `CORS_ALLOWED_ORIGINS` set:
   ```bash
   heroku config:set GOOGLE_CLIENT_ID="<your-google-oauth-web-client-id>" CORS_ALLOWED_ORIGINS="https://<your-vercel-app>.vercel.app" -a bolt-shortener
   ```
