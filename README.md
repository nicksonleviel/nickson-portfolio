# Personal portfolio and admin dashboard

A bilingual (English and Indonesian) portfolio website with a private, custom admin dashboard. The owner edits everything from the dashboard, previews drafts, publishes immutable versions and can roll back, without touching code.

- **Public site:** home with an opening animation and an optional interactive phone, projects gallery with filters, project case studies with zoomable app and website previews, about (experience, education, certifications, skills and languages), contact (email, WhatsApp, WeChat and social links) and CV. Accessibility menu with increased contrast and read aloud.
- **Admin dashboard:** profile, projects, side projects, experience, education, certifications, skills and languages, focus views, CV, media library, appearance, SEO, analytics, application links, settings, publishing.
- **Positioning:** iOS Developer first, with a software engineering and AI background. All content is entered by the owner. Nothing is pre-filled or invented.

## Documentation

| Guide | Read it to |
|---|---|
| [docs/setup-firebase-cloudinary.md](docs/setup-firebase-cloudinary.md) | Create the Firebase project, the admin account and the Cloudinary account |
| [docs/feature-summary.md](docs/feature-summary.md) | See what was added in each phase |
| [docs/test-cases.md](docs/test-cases.md) | Test every feature by hand |
| [docs/test-cases-before-commit.md](docs/test-cases-before-commit.md) | Test only the latest changes before a commit |
| [docs/admin-guide.md](docs/admin-guide.md) | Use the dashboard day to day, including the draft, preview, publish and rollback workflow |
| [docs/deployment.md](docs/deployment.md) | Push to GitHub, deploy on Vercel, add a custom domain later, fix common errors |
| [docs/seo-guide.md](docs/seo-guide.md) | Understand SEO in plain language and know what to fill in |
| [docs/analytics-and-privacy.md](docs/analytics-and-privacy.md) | See exactly what the analytics counts and what it never stores |
| [docs/api.md](docs/api.md) | Read your published content as JSON, for example from an iOS app |
| [docs/architecture.md](docs/architecture.md) | Understand the code structure, data model and security design |

## Technology

Next.js 16 (App Router, Cache Components) with TypeScript in strict mode, Tailwind CSS 4, Radix UI primitives, Motion, next-intl, Tiptap, React Hook Form with Zod, Firebase Authentication and Cloud Firestore (Admin SDK 13 on the server), Cloudinary, and Vercel for hosting. The package manager is npm.

## Quick start

Requirements: Node.js 24 and npm. The project pins Node 24 in `package.json`.

```powershell
npm install
copy .env.example .env.local   # then fill in the values, see docs/setup-firebase-cloudinary.md
npm run dev
```

Open http://localhost:3000. The admin is at http://localhost:3000/admin and redirects to the sign-in page.

### Working on the design without any accounts

Sample data lets you work on the interface with no Firebase or Cloudinary. It is **development only** and is refused in any production build.

```powershell
$env:CONTENT_SOURCE="mock"; npm run dev
```

Data lives in memory and resets when the server restarts. There is no sign-in in this mode, and the dashboard shows a "Prototype" banner. To use the real backend again, close the terminal or run `Remove-Item Env:CONTENT_SOURCE`, then start `npm run dev`.

## Environment variables

Put these in `.env.local` for local work and in Vercel for deployment. `.env.local` is git-ignored. Never commit it and never paste secrets into chat or screenshots.

| Variable | Visible in browser | Purpose |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | yes | Public Firebase web identifier, used by the sign-in form only |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | yes | Firebase web config |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | yes | Firebase web config |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | yes | Firebase web config |
| `FIREBASE_PROJECT_ID` | no | Firebase Admin SDK |
| `FIREBASE_CLIENT_EMAIL` | no | Service account email |
| `FIREBASE_PRIVATE_KEY` | no | Service account private key. Keep the `\n` sequences exactly as in the downloaded JSON |
| `ADMIN_UID` | no | The Firebase user id of the one administrator |
| `CLOUDINARY_CLOUD_NAME` | no | Cloudinary account name |
| `CLOUDINARY_API_KEY` | no | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | no | Cloudinary API secret. Never sent to the browser |
| `NEXT_PUBLIC_SITE_URL` | yes | The public address with no trailing slash. Used for canonical links and the sitemap |
| `CONTENT_API_KEY` | no | Optional. Secret key for the private JSON API, at least 32 characters. Without it the API is off. See [docs/api.md](docs/api.md) |
| `CONTENT_SOURCE` | no | Set to `mock` only for local design work. Never set on Vercel |

If the Firebase server variables are missing, the admin answers 404 in production. In development the sign-in page lists which variables are missing (names only).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit and authorization tests |
| `npm run test:firestore` | Publish and rollback tests on the Firestore emulator |
| `npm run test:e2e` | Browser smoke checks |

## Project structure

```
src/
  app/
    (public)/[locale]/      public pages (English at "/", Indonesian at "/id")
    (admin)/admin/          login, dashboard panels, draft preview
    api/                    auth session, media signing, analytics collector
    sitemap.ts, robots.ts   search engine files
  components/               public, admin, shared and ui components
  features/                 admin forms and actions grouped by topic
  lib/                      auth, firebase, cloudinary, seo, analytics, validation, theme, i18n
  repositories/             data access (Firestore, plus a development-only mock)
  services/                 publishing rules, published content reader
  i18n/                     interface text in English and Indonesian
  styles/tokens.css         every color and spacing token
tests/                      unit, firestore (emulator) and e2e (browser) tests
```

Rules the code follows: components do not touch the database, services hold business rules, repositories hold data access, Zod schemas validate every write and every read, and server-only modules start with `import "server-only"`.

## How content reaches the public

1. You edit and **save a draft**. Nothing public changes.
2. You **preview** the draft. Only a signed-in administrator can open the preview.
3. You **publish**. A new immutable version is written, verified, and only then made live.
4. If something is wrong, **roll back** to an earlier version. Your draft is not touched.

Details are in [docs/admin-guide.md](docs/admin-guide.md).

## Security summary

- One administrator. There is no public registration, and sign-up and account deletion are disabled in Firebase.
- Sign-in uses Firebase Authentication. The server verifies the token, checks it belongs to `ADMIN_UID`, and sets an HttpOnly, SameSite=Strict, Secure (in production) session cookie that lasts five days.
- Every admin page, server action and route handler verifies the session on the server. The middleware check is only an early redirect.
- State-changing route handlers check the request origin. Server actions use Next.js's built-in origin check.
- Firestore rules deny all direct browser access. All data goes through the server.
- Cloudinary uploads are signed on the server and limited to allowed folders and file types. The API secret never reaches the browser.
- Drafts are never exposed publicly. The public site only reads the active published version.
- Analytics stores aggregate daily counters only. See [docs/analytics-and-privacy.md](docs/analytics-and-privacy.md).

## Testing

| Command | What it checks | Needs |
|---|---|---|
| `npm test` | Authorization on every server action, sign-in, the admin gate, analytics path rules, publish validation, and that already stored content still loads | nothing |
| `npm run test:firestore` | Publish, failed publish, rollback, discard draft and the Firestore rules, against a local emulator | Java 11 or newer |
| `npm run test:e2e` | The public site and the dashboard in a real browser on the sample data, including publish and rollback, the gallery and zoom, media deletion and automated accessibility checks | `npx playwright install chromium` once. Stop `npm run dev` first |

None of them can reach your real Firebase or Cloudinary account.

GitHub Actions runs the type check, lint, all tests and a build on every push (`.github/workflows/ci.yml`). It needs no secrets.

**Adding a content field:** stored content is validated on every read, so a new field must have a default in `src/lib/validation/content.ts`. Otherwise the live site and every old version stop loading. `tests/unit/content-compatibility.test.ts` guards this.

## Known limits

- Video upload is implemented but has not been tested with a real video.
- Replacing or removing a CV leaves the old PDF in Cloudinary. This is deliberate, so older published versions never lose their file.
- Failed publish attempts remain in Firestore as hidden records.
- The media library shows up to 500 assets with no pagination.
- Analytics is a lightweight page-view counter, not a full analytics platform.
- The admin interface is in English only.

## Git workflow

```powershell
git add -A
git commit -m "describe the change"
git push
```

Vercel deploys every push to `master` as production and every other branch as a preview. See [docs/deployment.md](docs/deployment.md).
