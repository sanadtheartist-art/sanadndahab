# SEO Audit: sanadndahab.com

**Audit date:** 1 January 2027  
**Primary goal:** Help people find Sanad for mural work and for other art commissions, including portraits, canvas paintings, illustrations, and original artwork, in Dahab and across Egypt.  
**Languages currently represented on the site:** English and Egyptian Arabic.

The live-site measurements below record the audit baseline. A follow-up code pass is documented in [Implementation follow-up](#implementation-follow-up); those changes require a Vercel deployment before they change the live HTTP responses.

## Executive summary

The live site has a good base: HTTPS works, the homepage has a descriptive title and canonical URL, it exposes a sitemap, the portfolio pages have unique titles, and OpenAI's search crawler is allowed. Current homepage copy also describes Sanad as an artist, muralist, and painter, and names murals, portraits, canvas paintings, illustrations, and commissions.

The most important problems are technical and evidentiary:

1. **The `www` and non-`www` hosts both return `200 OK`.** The canonical points to `https://sanadndahab.com/`, but `https://www.sanadndahab.com/` stays on the `www` host. A permanent redirect should make one hostname the only version.
2. **Several SPA routes serve the homepage's raw HTML.** The initial HTTP response for `/blog`, an artwork detail URL, and `/admin` contains the homepage title and H1. Only mural project routes receive static page HTML from the build script.
3. **The homepage's initial HTML contains 85 words, one H1, no H2s, 17 H3s, and no external links.** The supplied checker reports the same 85-word and heading counts. The site adds more content after JavaScript runs, but crawlers and preview bots do not all render JavaScript the same way.
4. **The artist's public identity signals need cleanup.** The configured Instagram URL is `instagram.com/accounts/onetap/?next=` rather than a direct artist profile. The dynamic `sameAs` data currently comes from all social links, including contact links such as WhatsApp.
5. **The site claims several art services but has little indexed, service-specific evidence for them.** The published project pages are primarily murals. The current public settings sample contains one artwork item, marked sold, and no blog posts. Add actual portrait and canvas examples if you want those services to rank credibly.
6. **English and Arabic do not have distinct crawlable URLs.** The language switch is stored in local storage, so search crawlers generally receive the English URL and English initial HTML. Chinese, Russian, and other-language terms in JSON-LD or `llms.txt` do not make the site translated into those languages.

The pasted checker gives the homepage **80/100**, but its score is a tool-specific snapshot, not a ranking or indexing result. Its most useful observations are the raw HTML word and heading counts, the canonical mismatch, and the lab performance result. Its “800 words” suggestion is not a Google requirement. Google's guidance says there is no magic word count and that useful, clear content matters more than length.

## Scope and method

This report combines:

- The user-provided Backlinko/Semrush SEO checker report. Its scan date was not included in the pasted text.
- A source review of the current repository: homepage metadata, `SEO.jsx`, language state, prerendering, sitemap generation, project metadata, and default public settings.
- Live HTTP checks on 1 January 2027 for the homepage, `www` and non-`www` versions, `/blog`, one mural project, one artwork route, `/admin`, `robots.txt`, `sitemap.xml`, and `llms.txt`.
- A read of the public Firestore site settings used by the website, limited to public site fields relevant to discoverability.

Google Search Console, Bing Webmaster Tools, analytics, paid backlink/keyword data, and a verified Core Web Vitals field report were not available. No claim in this audit is a verified Google ranking or traffic figure.

## Current live-site snapshot

| Check | Observed result |
| --- | --- |
| Homepage HTTP response | `200 OK` |
| Homepage canonical | `https://sanadndahab.com/` |
| Homepage title and H1 | `Sanad | Artist, Muralist & Painter in Dahab, Egypt` |
| Homepage description | Names murals, portraits, canvas paintings, illustrations, and commissions across Egypt; 184 characters in the checker snapshot |
| Robots | Allows all crawlers; explicitly allows `OAI-SearchBot` |
| Sitemap | `200 OK`; 19 URLs: homepage, blog, and 17 mural project pages |
| `llms.txt` | `200 OK`; describes the artist and lists services and multilingual search phrases |
| `www` host | `https://www.sanadndahab.com/` returns `200 OK` without redirecting to the canonical non-`www` host |
| `/blog` raw response | `200 OK`, but initial title and H1 are the homepage title and H1 |
| `/artwork/art-1798562031246` raw response | `200 OK`, but initial title and H1 are the homepage title and H1 |
| `/admin` raw response | `200 OK`, with the homepage title and H1; the app sets `noindex` later in client JavaScript |
| Sample `/project/...` response | Has the project name in its title and H1 |
| Homepage raw HTML | 85 visible words, 1 H1, 0 H2s, 17 H3s, 0 external links |

The `200 OK` observations describe the first HTML response, before the React app changes the page. They do not prove what Google has ultimately indexed after rendering JavaScript.

## Findings by priority

### P0 — Make the hostname canonical in the server response

Both `https://www.sanadndahab.com/` and `https://sanadndahab.com/` currently return `200 OK`. The HTML declares the non-`www` URL canonical, but an HTML canonical is weaker and slower than consolidating the duplicate host at the server or hosting layer.

**Recommended fix:** Permanently redirect every `www` URL to the matching non-`www` path, preserve query parameters where appropriate, and make sure sitemap URLs and internal links use only the chosen host. Verify HTTP status and final URL for the homepage and a project URL after deployment.

### P0 — Fix and normalize artist profile links

The public settings currently include an Instagram URL that lands on Instagram's generic `accounts/onetap` route. The SEO component also places every social link into the artist's `sameAs` property; that list includes WhatsApp, which is better represented as a contact method than as an identity profile.

**Recommended fix:** Replace the Instagram URL with the exact public artist profile URL. Keep only stable identity profiles in `Person.sameAs` (for example, verified Instagram, Facebook, TikTok, or portfolio profiles). Represent WhatsApp as a contact point. Keep the DailyDahab listing only while it is a correct, active listing for Sanad.

### P1 — Return the right HTML for every indexable URL

The production build statically generates the homepage and mural project directories. The `/blog`, artwork, meetup, and section routes are client-rendered SPA routes. Live requests to `/blog` and an artwork URL currently return the home-page title and home-page static content before JavaScript runs. `/admin` receives that same indexable HTML before the client changes its robots meta tag to `noindex`.

This creates inconsistent signals for crawlers that do not run the app, social preview bots, and other tools. Google can render JavaScript, but its own documentation describes separate crawl, render, and index phases and notes that other crawlers may not run JavaScript.

**Recommended fix:**

- Pre-render or server-render each public artwork and blog detail URL with its own body, title, description, canonical URL, social image, and appropriate structured data.
- Keep empty or unpublished blog, artwork, and meetup routes out of the sitemap until they have public content.
- Make `/admin` return an appropriate server-delivered `noindex` page or access-controlled response. Do not rely only on a React effect to protect it from indexing.
- Return real `404` status codes for missing project, artwork, and blog IDs rather than rendering a generic homepage with `200 OK`.

### P1 — Expand useful homepage content without chasing an arbitrary word count

The checker counted 85 words in the initial homepage HTML and saw 17 project H3s but no H2s. That count matches a direct check of the live response. The rendered app has more page sections, but the initial HTML makes the main offer and portfolio context very brief.

The checker recommends 800 words. Treat that as a generic tool suggestion, not a target. Google says there is no preferred word count. Add the information a potential client needs: what kinds of commissions Sanad accepts, how the process works, representative work, project locations, materials or scale when relevant, and how to request a quote.

**Recommended fix:** Add a small set of meaningful H2 sections in the existing visual design, such as “Murals and wall painting,” “Portraits and canvas art,” “Selected projects,” and “Commissioning artwork.” Give each section useful, original copy and link it to real examples. Keep one H1 and use headings in a logical order.

### P1 — Give portraits and canvas work visible portfolio evidence

The current metadata and copy name portraits, canvas paintings, illustrations, and original art. That is useful positioning, but the public project set is largely mural work. The current settings sample contains one artwork record and it is marked sold; the blog-post collection is empty in the checked public settings.

**Recommended fix:** Publish individual examples for portraits, canvas paintings, and illustrations when available. Include the artwork image, title, medium, dimensions, year, commission status, and a short description. Use a unique crawlable URL per significant public piece. Only state services that Sanad is currently prepared to accept.

This gives search engines and AI systems concrete work to cite instead of asking them to infer every capability from a list of service words.

### P1 — Use distinct URLs if Arabic search visibility is a goal

The interface stores `en` or `ar` in browser local storage. The language changes after page load but does not create a distinct URL for Arabic. The initial HTML is English, and the site does not publish reciprocal `hreflang` URLs.

**Recommended fix:** If translated pages are in scope, create stable Arabic URLs with fully translated primary content and corresponding self-canonicals and reciprocal `hreflang` links. Keep the current English and Arabic language switcher working with those URLs. Do not add `hreflang` entries for Russian or Chinese until actual translated versions exist.

### P1 — Make the sitemap accurate and data-driven

The live sitemap lists the homepage, `/blog`, and 17 project URLs. The build script hard-codes the same `lastmod` date (`2026-12-29`) for every page. It does not include public artwork detail URLs. The blog is listed even though the checked public settings contain no posts and its initial HTML is the homepage.

**Recommended fix:** Generate the sitemap from the set of published, canonical, indexable pages. Add artwork or blog pages only when they have public content and a correct route. Set `lastmod` from actual content updates. Google ignores `<priority>` and `<changefreq>`; accurate URLs and trustworthy `lastmod` values matter more.

### P2 — Improve service and location page coverage

The homepage currently carries most of the service and geographic targeting. It names Dahab, South Sinai, and commissions across Egypt. The area-served schema lists Dahab, Nuweiba, Sharm El Sheikh, Taba, Saint Catherine, South Sinai, and Egypt.

**Recommended fix:** Create a few substantial service pages, not a thin page for every city. A useful first set would be murals/wall painting, portrait commissions, and canvas/custom artwork. Add location-specific pages only where Sanad can show actual projects, clients, or useful service details. Avoid publishing repeated location pages whose only difference is the town name.

### P2 — Improve performance using repeatable measurements

The pasted checker reports mobile score 74 and desktop score 68. It reports mobile LCP of 60.0 seconds and desktop LCP of 5.7 seconds, with no sufficient field data for Core Web Vitals. The 60-second mobile value is severe if repeatable, but this is one tool run and should be rechecked before attributing a cause.

**Recommended fix:** Re-run PageSpeed Insights and Lighthouse on the live homepage and a project page. Compare multiple mobile runs. Inspect the LCP element, image transfer size, hero video behavior, font loading, layout shifts, and JavaScript cost. Use Search Console's Core Web Vitals report for field data when enough users are measured. The code includes remote media, Google Fonts, Firebase, and large JavaScript chunks, so measure those resources before changing them.

### P2 — Make business identity consistent outside the site

The site has a DailyDahab listing reference and Facebook/TikTok/WhatsApp defaults. Consistent, direct profile URLs and third-party references can support trust and discovery more than extra hidden keyword variations.

**Recommended fix:** Verify that the public business name, artist name, website URL, phone/contact details, and location are consistent on active profiles and relevant directories. If Sanad is eligible for a Google Business Profile, use an accurate service-area setup and comply with Google's requirements. Ask clients or venues to link to the relevant project page when they publish a case study. Request real reviews only from genuine clients.

## Review of the supplied SEO checker report

| Checker item | Audit conclusion |
| --- | --- |
| **SEO score: 80/100** | A checker score is not a ranking position or Search Console health score. Use its component evidence, not the composite number, as the action list. |
| **Thin content: 85 words / suggestion to reach 800** | The 85-word count is reproducible in the raw homepage HTML. Fix the missing service and project context, not a word-count quota. |
| **Headings: no H2; 17 H3** | Reproduced in the raw homepage HTML. Add proper section headings in the prerendered content and ensure they match the rendered sections. |
| **Description: 184 characters** | Accurate. The current copy can be shortened for clarity and snippet fit. A possible 156-character version is: “Sanad is a Dahab-based Egyptian artist creating murals, portraits, canvas paintings and custom artwork. Available for commissions in Dahab and across Egypt.” Google may still choose a different snippet. |
| **Canonical mismatch** | Confirmed hostname issue: `www` and non-`www` both return `200 OK`, while the canonical is non-`www`. Add a permanent host redirect. |
| **Mobile 74 / desktop 68; LCP 60s / 5.7s** | Important lab warning, especially mobile. Re-run and identify the actual LCP element. The report itself says field Core Web Vitals data is unavailable. |
| **Authority Score 2; ranking keywords 0; 270 referring domains** | Third-party provider estimates, not verified Google data. The “0 keywords” value does not prove the site has no impressions or indexed pages. Check Search Console and backlink quality directly. |
| **No social profiles detected** | The raw HTML has no external links. The rendered app has social links, but one configured Instagram link is generic/invalid. Server-render direct profile links. |
| **Local schema detected** | `ProfessionalService` is present. The schema name still says “Mural Artist in Dahab,” which is narrower than the page title and updated artist copy. Use a consistent artist/service entity name. |
| **No map or coordinates** | Not automatically a defect for a commission-based artist with no public studio. Do not invent coordinates or opening hours. Add a map only if it represents a real public location. |
| **Accessibility: 92/100; contrast, landmarks, skip link warnings** | Review the contrast and navigation warnings for real users. Add semantic landmarks and a skip link where missing. These are usability/accessibility improvements; the checker score itself is not an SEO ranking signal. |
| **Content-to-code ratio 124.6%** | This checker ratio is not a recognized ranking target. Do not optimize for it. |

## Current keyword and topic map

Use the terms below naturally in visible page titles, headings, descriptions, artwork captions, and project details. Do not repeat every phrase on every page.

| Intent | Useful topic phrases |
| --- | --- |
| Local artist discovery | artist in Dahab; Dahab artist; Egyptian artist in Dahab; visual artist in South Sinai |
| Murals | mural artist in Dahab; muralist in Egypt; custom murals; wall painting; street art; graffiti artist; mural commissions |
| Portraits | portrait artist in Egypt; custom portrait painting; portrait commissions; painted portraits |
| Canvas and other work | canvas painting; original paintings; custom artwork; drawing commissions; illustration; commissioned artwork |
| Geography | Dahab; South Sinai; Nuweiba; Sharm El Sheikh; Taba; Saint Catherine; Egypt |
| Arabic | فنان في دهب; فنان مصري; فنان جداريات; رسام بورتريه; لوحات كانفس; رسم ولوحات حسب الطلب |

The current `metaKeywords` setting has been reduced to a relevant list, but that field is not a ranking lever: Google explicitly says it ignores the meta-keywords tag. Keep the meaningful terms in actual page copy and artwork/project pages instead.

## Prioritized implementation plan

### First: fix the confirmed technical and identity issues

1. Redirect `www` to the canonical non-`www` hostname.
2. Replace the generic Instagram URL and separate identity profiles from WhatsApp contact data.
3. Ensure `/admin` is server-side `noindex` or access-controlled, and that missing public detail pages return `404`.
4. Pre-render public artwork and blog detail routes with route-specific metadata and body content.
5. Rebuild the sitemap from published indexable routes and actual modification dates.

### Then: publish stronger evidence for the full artist profile

1. Publish portrait and canvas examples with clear descriptions and real images.
2. Create useful service pages for mural, portrait, and canvas/custom artwork commissions.
3. Add client, venue, city, scale, year, and process details to project pages where the information is available and approved for publication.
4. Add properly localized Arabic URLs if Arabic organic search performance is a priority.
5. Keep the `Person`, `ProfessionalService`, and `VisualArtwork` structured data synchronized with visible page content.

### Measure progress

- Verify the domain in Google Search Console and Bing Webmaster Tools.
- Submit the canonical sitemap and inspect the homepage, `/blog`, a project page, and each new service/artwork page.
- Track impressions, clicks, queries, indexed URLs, and page indexing errors by page group.
- Track WhatsApp clicks and contact form submissions as conversions.
- Recheck Core Web Vitals using field data and repeated lab runs.
- Review a fixed set of English and Arabic prompts monthly in ChatGPT and Gemini; record whether the answer mentions Sanad and whether it cites the website. AI answers vary, so treat this as a trend, not a guaranteed ranking.

## What is already working

- The homepage has one H1 and a relevant, readable title.
- English copy now describes artist, mural, portrait, canvas, illustration, and commission services.
- Arabic SEO copy includes art and commission terms across Egypt.
- Main page uses a canonical URL and social-preview metadata.
- The live `robots.txt` is accessible and allows `OAI-SearchBot`.
- The live sitemap is accessible and contains the homepage plus mural project URLs.
- Mural project pages have individual titles and H1s in the initial HTML.
- Project cards expose crawlable anchor links and descriptive image alt text in the prerendered homepage.
- The site uses HTTPS and serves a favicon.

## Sources and references

### Site evidence

- Live homepage: <https://sanadndahab.com/>
- Live robots rules: <https://sanadndahab.com/robots.txt>
- Live sitemap: <https://sanadndahab.com/sitemap.xml>
- Live AI-readable profile: <https://sanadndahab.com/llms.txt>
- User-provided Backlinko/Semrush SEO checker output pasted into the conversation.

### Official search guidance

- [Google SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) — useful, people-first content; no magic word count; Google ignores meta keywords and warns against keyword stuffing.
- [Google JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) — Google crawl/render/index phases, unique titles and snippets, and prerendering/server rendering benefits.
- [Google structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) — structured data must accurately represent visible page content.
- [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) — use accurate `lastmod`; Google ignores `priority` and `changefreq`.
- [Google guidance for multilingual and multi-regional sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites) — use separate URLs and `hreflang` for language versions.
- [Google AI features and your website](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) — AI search visibility follows sound Search fundamentals and useful content.
- [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots) — OAI-SearchBot controls inclusion in ChatGPT search crawling; GPTBot has a separate purpose.

## Implementation follow-up

After the baseline checks above, the following fixes were prepared in the repository. They are not live until the Vercel project deploys this code.

- **Canonical host:** Updated the hostname-scoped Vercel redirect to permanently send `www.sanadndahab.com` to the non-`www` host while preserving paths and queries. Vercel must have the `www` hostname attached to the same project for the rule to run; verify the redirect after deployment.
- **Static HTML:** The homepage prerender now has H2 service sections and direct Instagram, Facebook, and TikTok profile links. Published project, artwork, meetup, and blog entries receive route-specific titles, descriptions, canonical URLs, social metadata, and structured data at build time.
- **Dynamic content routes:** Static files are served first, with SPA fallback retained for content published through the live admin after a build. New Firestore items get fully prerendered metadata on the next deployment.
- **Sitemap:** The build now generates URLs from published projects, visible artwork, visible meetups, and published blog posts. It omits an empty blog from the sitemap and derives `lastmod` from available record timestamps instead of hard-coding one date. It no longer emits `priority` or `changefreq`.
- **Admin and missing URLs:** `/admin` now has a static `noindex, nofollow` HTML response. The Vercel fallback uses a dedicated noindex 404 page without a homepage canonical.
- **Social identity:** Replaced the generic Instagram URL with the supplied profile `https://www.instagram.com/sanadndahab/`. The app normalizes the stale Firestore placeholder at runtime and excludes WhatsApp from the artist's `sameAs` profiles.
- **Description length:** The English homepage meta description was shortened to 156 characters while keeping mural, portrait, canvas, Dahab, and Egypt relevance.
- **Structured data:** Removed non-English keyword strings from `knowsAbout`; they remain in `llms.txt`. The schema now describes the visible English and Arabic service content.

The code build succeeded and the generated JSON-LD was checked. A new PageSpeed Insights API request was rate-limited (`429`), so the supplied mobile/desktop performance results still need a repeatable follow-up measurement. Search Console and analytics were not available during this pass.

