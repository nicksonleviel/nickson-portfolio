# Architecture

## Layers

```
React components      presentation only, no database access
  features/           admin forms and server actions per topic
services/             business rules (publish validation, change detection)
repositories/         the only code that reads or writes data
  firestore/          production implementation
  mock/               development-only in-memory implementation
lib/                  auth, firebase, cloudinary, seo, analytics, validation, theme, i18n
```

Server actions and route handlers always do the same four steps: **authorize, validate with Zod, act, return a typed result**. `runAdminAction` in `src/lib/actions.ts` is the standard pipeline for admin actions.

Zod schemas in `src/lib/validation/content.ts` are the single source of truth. TypeScript types are inferred from them. Data is validated when it is written and again when it is read.

## Rendering

Public pages are Server Components. Published content is read through one cached function (`getPublishedContent`, tagged `published`). Publishing and rollback call `updateTag("published")`, which refreshes every page that used it. The home, Projects and About pages have a second version per focus, prerendered at `/[locale]/focus/[focus]`. `proxy.ts` serves them for `?focus=` addresses, and the internal address itself answers 404. `applyFocus` in `src/lib/content/focus.ts` rearranges the content, so the views are the same components. Links between public pages use `SiteLink`, which keeps the focus.

Admin pages and the preview read the session, so they render per request behind a loading boundary. Client Components are used only where interaction needs them.

## Authentication and authorization

1. The login form signs in with the Firebase browser SDK and gets a short-lived ID token.
2. `POST /api/auth/session` verifies the token, requires `uid === ADMIN_UID`, and creates a Firebase **session cookie** (five days). The cookie is HttpOnly, SameSite=Strict, and Secure in production.
3. `getAdminUid()` verifies the cookie with Firebase, including revocation, on every protected request.
4. Sign-out revokes the administrator's refresh tokens, so a copied cookie stops working.
5. `proxy.ts` only redirects visitors who have no cookie. It is not authorization.

Route handlers that change state check the request origin (`src/lib/auth/origin.ts`). The Admin SDK bypasses Firestore rules, so authorization is explicit in the server code.

## Firestore data model

```
drafts/main/singletons/{profile | siteConfig}
drafts/main/{projects | experience | education | skills}/{id}
publishedVersions/{vN}                          metadata: number, createdAt, note, status, publishedBy
publishedVersions/{vN}/singletons/...           an immutable copy of the draft
publishedVersions/{vN}/{projects | ...}/{id}
siteState/current                               { activeVersionId, previousVersionId, activatedAt, activatedBy }
siteState/counter                               { lastNumber }
media/{id}                                      uploaded asset records
analyticsDaily/{YYYY-MM-DD}                     { total, pages: {...}, projects: {...} }
applicationLinks/{code}                         { label, focus, locale, createdAt, visits, lastVisit, projects: {...} }
```

Focuses live in `siteConfig.focuses`. Projects and skills store the ids of their focuses. App details (device, screenshots, demo video, store links) are in `project.app`. Fields added after the first release have defaults in the schema, so older documents and versions still load.

Case-study content (sections and rich text) is stored as one validated JSON string per project, because Firestore limits nesting depth and forbids nested arrays.

## Publishing

1. Validate the whole draft.
2. Reserve the next version number in a transaction.
3. Create `publishedVersions/vN` with status `writing`.
4. Write the snapshot in batches of at most 400 writes. Hidden projects are left out.
5. Count the written documents and compare with what was expected.
6. Set the status to `ready`.
7. Only now update `siteState/current`.

If any step fails the version is marked `failed`, the active pointer is untouched, and the version never appears in history. Rollback validates the chosen version and moves the pointer. Published versions are never modified.

## Media

The browser asks `/api/media/sign` for a signature (administrator only). The server signs the folder and the allowed formats. The browser uploads straight to Cloudinary. The server then fetches the asset's real metadata from Cloudinary and stores that. Public images are delivered from Cloudinary with automatic format and compression and a responsive `srcset`. Videos get a poster frame and compressed delivery.

## Analytics

See [analytics-and-privacy.md](analytics-and-privacy.md). The public collector can only call `recordView` and `recordLinkView`, through a write-only accessor (`getAnalyticsWriter`).

## JSON API

`GET /api/v1/content` returns the published content to a caller with `CONTENT_API_KEY`. It reads through `getPublishedContent`, like the website. `src/lib/api/content.ts` lists every field by hand, so new admin fields are never exposed by accident. See [api.md](api.md).

## SEO

`src/lib/seo` builds titles, descriptions, canonical links, language alternates, sharing tags and structured data from published content. `src/app/sitemap.ts` and `src/app/robots.ts` generate the search engine files. See [seo-guide.md](seo-guide.md).

## Design system

Every color is a CSS variable in `src/styles/tokens.css`. Components use semantic utilities (`bg-surface`, `text-muted`) and never raw colors. Presets (emerald, arctic crimson, monochrome), light or dark modes and increased contrast reuse the same tokens. `src/lib/theme/presets.ts` mirrors them for contrast checks in the admin.

## Motion
Public motion follows the administrator's animation intensity (`data-motion` on `<html>`, `useMotionLevel()` in components) and the visitor's reduced-motion setting. Nothing needs JavaScript to be readable.
- `.press` in `globals.css` is the springy press for buttons and pills. It owns the whole CSS transition of the control, so do not add `transition-*` classes next to it.
- `pointer-effects.tsx` moves the light behind the page and tilts every element marked `data-tilt`. Mouse only.
- `sliding-pill.tsx` is the moving background of the selected item in the navigation, the filters and the case study index. It is measured inside its group (`data-pill-group`), not on the page, so scrolling during a navigation cannot move it.
- `project-image-transition.tsx` grows a card image into the project page with React's `ViewTransition`. Links opt in with `transitionTypes={["project"]}`. The browser's own Back button does not animate.
- `site-intro.tsx` plays the opening animation and `page-transition.tsx` fades between pages.
- `carousel.tsx` (iPhone), `preview-grid.tsx` (iPad and website) and `scrolling-screen.tsx` (long screenshots) show app previews. `lightbox.tsx` opens them full screen and `zoomable.tsx` zooms in steps or with the slider, and pans when zoomed.
- `hero-phone.tsx` is the interactive phone in the home hero. Icons and opened apps share a Motion `layoutId`. No parent of the icons may be scaled or rotated, or the app opens from the wrong place.
