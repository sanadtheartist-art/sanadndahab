# TODO for Sanad

Items below need your real facts, approval, or dashboard actions. Nothing here was invented or changed on live services.

## 1. Content to add or confirm (before publishing)
- **Commission steps (Phase 3):** Confirm or edit the 3 drafted steps in `src/config/siteFacts.js` (`COMMISSION_STEPS_DRAFT`):
  1. Send a wall photo & size
  2. Get a sketch & clear price
  3. Painting days & finish
- **Testimonials:** Left off the homepage because none exist in the repo or database. Send real client quotes (name + venue + short quote) when ready.
- **Mural details (in `/admin` → Murals → Edit → "More details"):**
  - Set `Service filter` (`underwater`, `bedouin`, `graffiti`, or `facade`) on each mural so the 4 homepage filters are accurate.
  - Add `Dimensions` / `Time taken` / `URL slug` / `Location` where missing (e.g., `WALL OF FAME`, `sukun camp`).
  - Add `Before photo URL` and `After photo URL` on murals that have before/after shots.
- **Art Shop `medium` field:** Fill in medium (e.g., *Acrylic on canvas*) for each painting in `/admin` → Paintings.
- **Instagram profile URL:** The old default was a login redirect placeholder (`instagram.com/accounts/onetap/?next=`). Add your real Instagram URL in `/admin` → Links & Greeting.
- **Arabic `/ar/` draft (Phase 5):** Review and rewrite `src/config/arabicDraftStrings.js` in your own voice. Keep `ARABIC_PUBLISHED = false` until you approve it (currently `/ar/` is built with `noindex, nofollow` and excluded from `sitemap.xml`). When approved, change `ARABIC_PUBLISHED = true` and remove the `/ar` `X-Robots-Tag` header rule in `vercel.json`.

## 2. Security & hosting setup (do before merging `upgrade`)
- **Vercel Environment Variables** (server-side only — never prefix with `VITE_`):
  - `CLOUDINARY_CLOUD_NAME`
  - `CLOUDINARY_API_KEY`
  - `CLOUDINARY_API_SECRET`
  - `CLOUDINARY_UPLOAD_FOLDER` (optional, defaults to `sanadndahab`)
  - `FIREBASE_PROJECT_ID` (`my-art-portfolio-43d92`)
  - `ADMIN_UID` (from Firebase Console → Authentication → Users → User UID)
  - `VERCEL_DEPLOY_HOOK_URL` (optional — powers the **Rebuild HTML** button in `/admin` without exposing the hook URL)
- **Disable unsigned Cloudinary uploads:** After confirming signed uploads work in `/admin` on a preview deploy, disable the old `portfolio_unsigned` preset in Cloudinary Settings.
- **Firestore & Storage rules:** Open `firestore.rules`, replace `REPLACE_WITH_YOUR_FIREBASE_ADMIN_UID` with your real UID, verify every live mural in `projects` has `status == "published"`, test in Firebase Console Rules Playground (as signed-out AND as your UID), then publish both `firestore.rules` and `storage.rules`.
- **HTML/JS in database risk:** `PageSections.jsx` still contains `CustomCodeBlock` (`innerHTML` + `<script>` inside Shadow DOM — **not** sandboxed) and `customBody` (`dangerouslySetInnerHTML`). Confirm if you want those removed. (Project page embeds in `ProjectDetails.jsx` were already restricted to safe YouTube URLs via `YouTubeFacade`.)
- **Legacy files left intact (confirm before deleting):**
  - `public/_redirects` (leftover Netlify config — unused on Vercel)
  - `scripts/prerender.js` (old broken prerender script — replaced by `scripts/generate-static.mjs`)
  - `public/favicon.svg` (465 KB — replaced in `index.html` by `public/assets/favicon.svg` 445 bytes)
  - `flatten.cjs`, `src/App.css`, `src/components/Decorations.jsx`, `src/assets/hero.png`, `react.svg`, `vite.svg`
  - `framer-motion` and `react-helmet-async` in `package.json`
  - Note: `projects_dump.json` is kept only as an offline fallback for `generate-static.mjs`.

## 3. Manual tests after deploying a preview
- Sign in to `/admin`.
- Add, edit, and delete a test mural, painting, and meetup.
- Upload a test image via signed `/api/cloudinary-sign` (verify `POST /api/cloudinary-sign` returns `401` when called without a token).
- Test **Rebuild HTML** in `/admin` (if `VERCEL_DEPLOY_HOOK_URL` is configured).
- Test Firestore rules as a signed-out visitor and as a different (non-admin) Firebase account (drafts and `messages`/`mediaLibrary` must be denied).
- Verify `https://www.sanadndahab.com` and `http://sanadndahab.com` return a **single 301** to `https://sanadndahab.com/`.
- Verify an unknown URL (e.g. `https://sanadndahab.com/does-not-exist`) returns **HTTP 404**.
- Visually check widths: **360 px, 390 px, 768 px, 1440 px**.
- Validate JSON-LD from `/` and one `/work/<slug>/` page on `https://validator.schema.org/`.

## 4. Your jobs outside the code
- **Google Search Console:** Verify `sanadndahab.com` and submit `https://sanadndahab.com/sitemap.xml`.
- **Google Business Profile:** Create/claim your Dahab listing linking to `https://sanadndahab.com/`.
- **Daily Dahab listing:** Update the title to include **Sanad** and **Dahab**, and ensure it links to the non-`www` URL `https://sanadndahab.com/`.
- **Backlinks:** Ask camps, hotels, restaurants, and venues you painted to link back to `https://sanadndahab.com/`.
- **Redeploy & re-check:** Merge `upgrade` when happy, redeploy on Vercel, and re-run **Seobility** to confirm the score jump.
