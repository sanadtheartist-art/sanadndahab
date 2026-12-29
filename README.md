# Sanad · Murals, Dahab (`sanadndahab.com`)

Portfolio website for **Sanad (Mahmoud Sanad)** — illustrator, mural artist, and freediver based in Dahab, South Sinai, Egypt.

## Stack & Hosting
- **Frontend:** React 19 + Vite 8 + React Router 7
- **Static HTML generation:** `scripts/generate-static.mjs` runs automatically after `vite build` (`npm run build`), pulling published murals and global settings from Firestore REST API to emit:
  - `dist/index.html` (full visible HTML + `ProfessionalService` & upcoming `Event` JSON-LD)
  - `dist/work/<slug>/index.html` (per-mural HTML + `VisualArtwork` JSON-LD)
  - `dist/ar/index.html` (draft Arabic RTL page — `noindex` until approved)
  - `dist/404.html`, `dist/sitemap.xml`, `dist/robots.txt`
- **Database & Auth:** Firebase (`projects`, `settings/global`, `messages`, `mediaLibrary`)
- **Media:** Signed Cloudinary uploads via serverless endpoint `api/cloudinary-sign.js`
- **Hosting:** Vercel (`vercel.json` handles `www` → non-`www` 301 redirect, `X-Robots-Tag: noindex, nofollow` on `/admin` and draft `/ar`, and real HTTP 404 via `404.html`)

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

Builds the SPA into `dist/` and generates static HTML, mural pages, `sitemap.xml`, `robots.txt`, and `404.html`.

## Environment Variables (Vercel)

Copy `.env.example` for reference. **Never commit secrets or prefix server secrets with `VITE_`.**

Required server-side env vars:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_UPLOAD_FOLDER` (optional, defaults to `sanadndahab`)
- `FIREBASE_PROJECT_ID` (`my-art-portfolio-43d92`)
- `ADMIN_UID` (your Firebase Auth User UID)
- `VERCEL_DEPLOY_HOOK_URL` (optional — enables the **Rebuild HTML** button in `/admin` without exposing the hook URL)

## Admin Dashboard (`/admin`)
- Top horizontal navigation: **Overview · Murals · Paintings · Meetups · Blog · FAQ · Inbox · Site Images · Links & Greeting · Media Library**
- Click **Rebuild HTML** in the top bar after publishing changes to refresh static HTML and sitemap pages.
- Draft security rules live in `firestore.rules` and `storage.rules` — replace the UID placeholder and test before publishing in Firebase Console.

## Draft Arabic Version (`/ar/`)
- Copy lives in `src/config/arabicDraftStrings.js`.
- Keep `ARABIC_PUBLISHED = false` until Sanad reviews and rewrites the Arabic text. Flipping it to `true` removes `noindex`, adds `/ar/` to `sitemap.xml`, and adds `hreflang="ar"` to the home page.

See `TODO-FOR-SANAD.md` for remaining manual tasks, missing content, and post-deploy checks.
