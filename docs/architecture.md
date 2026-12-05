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

Public pages are Server Components. Published content is read through one cached function (`getPublishedContent`, tagged `published`). Publishing and rollback call `updateTag("published")`, which refreshes every page that used it. Admin pages and the preview read the session, so they render per request behind a loading boundary. Client Components are used only where interaction needs them.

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
```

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

See [analytics-and-privacy.md](analytics-and-privacy.md). The public collector can only call `recordView`, through a write-only accessor (`getAnalyticsWriter`).

## SEO

`src/lib/seo` builds titles, descriptions, canonical links, language alternates, sharing tags and structured data from published content. `src/app/sitemap.ts` and `src/app/robots.ts` generate the search engine files. See [seo-guide.md](seo-guide.md).

## Design system

Every color is a CSS variable in `src/styles/tokens.css`. Components use semantic utilities (`bg-surface`, `text-muted`) and never raw colors. Presets (emerald, arctic crimson, monochrome) and light or dark modes reuse the same tokens. `src/lib/theme/presets.ts` mirrors them for contrast checks in the admin.
