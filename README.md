# Sanad's art portfolio

## Run locally

1. Install the project dependencies with `npm install`.
2. Start the development server with `npm run dev`.
3. Open the local URL printed by Vite.

## Edit the public site

- Fixed English and Egyptian Arabic copy and SEO text: [`src/config/siteContent.js`](src/config/siteContent.js)
- Color palette and responsive layout: [`src/site.css`](src/site.css)
- First-load HTML title and description for search engines: `index.html` (keep these aligned with the English SEO entries in `siteContent.js`)
- Mural photos and project details: sign in at `/admin`, then use **Manage Projects**.
- Artwork for sale, upcoming meetups, social links, and the optional artist-support link: `/admin` → **Art & Meetups**. Add content in both languages when needed, then select **Save all content**.

The dashboard saves editable lists to the existing Firebase `settings/global` document. Photo uploads use the existing Cloudinary setup. More detailed editing steps are in [`docs/site-content.md`](docs/site-content.md).

## Build

Run `npm run build` to create the production site in `dist/`.

## Android admin app

The admin dashboard is packaged separately from the public portfolio:

1. Install dependencies with `npm install`.
2. Create an Android project once with `npx cap add android`.
3. Build and sync it with `npm run android:sync`.
4. Open Android Studio with `npm run android:open`.
5. To build a debug APK from the command line, run `npm run android:apk`. The APK will be at `android/app/build/outputs/apk/debug/app-debug.apk`.

The Android app uses the same Firebase and Cloudinary configuration as the web admin. `dist-admin/` is the standalone admin bundle and is not added to the public site.
