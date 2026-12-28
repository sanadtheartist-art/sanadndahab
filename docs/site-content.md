# Updating the site content

The public site's fixed headings, navigation labels, descriptions, and interface messages live in [`src/config/siteContent.js`](../src/config/siteContent.js). Update both `en` and `ar` entries when changing public copy. The Arabic version uses Egyptian Arabic. Keep this copy in the source so the artist's introduction and mural description remain part of the rendered page instead of being controlled by a dashboard field.

The flat-color palette and responsive layout are in [`src/site.css`](../src/site.css).

The language button on the site switches between English and Arabic and remembers the visitor's choice on that device.

## Customizing the loading and not-found screens

The global loading screen is a separate component in [`src/components/LoadingScreen.jsx`](../src/components/LoadingScreen.jsx). Its text comes from the `loading` values in `siteContent.js`; its appearance is controlled by the `.site-loading-screen`, `.loading-mark`, `.loading-progress`, and `.loading-label` rules in `src/site.css`.

The 404 page is a separate component in [`src/pages/NotFound.jsx`](../src/pages/NotFound.jsx). Its copy comes from `pageNotFound`, `pageNotFoundText`, `returnHome`, and `footerTagline`; its appearance is controlled by the `.not-found-*` rules in `src/site.css`.

## Updating search and sharing metadata

The authoritative, bilingual SEO title, description, and focused keyword list are the `seoTitle`, `seoDescription`, and `seoKeywords` values in `src/config/siteContent.js`. Update both languages together. The initial HTML fallback is in `index.html`; keep its English metadata aligned with the English values and its Open Graph/Twitter image pointed at the existing `public/assets/og-preview.png`.

The hard-coded asset paths live in [`src/config/siteAssets.js`](../src/config/siteAssets.js). Replace `public/assets/og-preview.png` to change the site-wide share thumbnail and `public/favicon.svg` to change the browser favicon; these are not overridden by dashboard settings. Individual mural pages can still use their own project thumbnail. `src/components/SEO.jsx` applies the localized metadata, canonical URL, social preview image, and structured data after the site settings load. The production domain is also listed in `public/sitemap.xml` and `public/robots.txt`; update those files if the domain changes. Avoid long keyword dumps: use a short set of accurate phrases that describe the actual services and location.

## Updating murals

Sign in at `/admin`, choose **Manage Projects**, then **Publish New** or **Edit**. Add the mural title, description, photo, location, year, and category. Published projects appear in the main **Murals & projects** gallery; drafts stay hidden.

## Adding artwork for sale

In `/admin`, open **Art & meetups** and choose **Add artwork**. Enter the title and description in English and Egyptian Arabic, set a price in EGP, upload a photo (or paste an image URL), and keep **Visible on site** enabled. Save changes to publish it. Use the sold switch to mark a piece sold without deleting it.

## Adding a meetup

In **Art & meetups**, choose **Add meetup** and fill in its bilingual title and description, date, time, place, price, number of places, and booking link. Enable **Visible on site** and save. Past meetups are automatically hidden from the upcoming list.

## Social and support links

In **Art & meetups**, edit the artist's social links or add an optional **Support the artist** URL. Links are shown on the public site only when a URL is provided.

The dashboard saves artwork, meetups, and public links to the existing Firebase `settings/global` document. Image uploads use the existing Cloudinary setup. No code change or new database collection is needed to maintain these lists.
