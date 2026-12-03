---
inclusion: always
---

# Technology and Conventions

## Read the bundled docs first
This repo runs **Next.js 16.5 / React 19.3** with breaking changes versus older versions. `AGENTS.md` requires reading the relevant guide in `node_modules/next/dist/docs/app/` before writing Next.js code. Do not rely on memory for: `proxy.ts` (replaces `middleware.ts`), Cache Components (`use cache`, `cacheTag`, `updateTag`), `next/root-params`, async `params`/`cookies()`/`headers()`, `PageProps`/`LayoutProps` helpers.

## Current repository facts
- Next 16.5.0, React 19.3.1, Tailwind 4.3.3 via `@tailwindcss/turbopack` loader configured in `next.config.ts` (no PostCSS config). Turbopack only; do not add webpack-only config.
- `next.config.ts` already sets `cacheComponents: true` and `partialPrefetching: true`. Keep both. Cache Components requires the Node.js runtime. Never export `runtime = "edge"`.
- Path alias `@/*` currently maps to `./*`. After the `src/` migration it maps to `./src/*`.
- Node 24 locally. Set Vercel project Node version to 22.x or newer (`firebase-admin` 14 and `next-cloudinary` 7 require Node >= 22).
- ESLint 10 flat config with `eslint-config-next`. TypeScript `strict: true`.

## Stack (justified in design.md)
Next.js App Router, TypeScript, Tailwind CSS v4, shadcn/ui (copied source, Radix based), Motion, next-intl, Tiptap, React Hook Form + Zod, Firebase Auth (client SDK on login page only), Firebase Admin SDK + Firestore (server only), Cloudinary (server signing), Vercel. Tests: Vitest + Testing Library, Playwright.
Do not add a dependency without a one-line justification in the PR or task note. Do not install Firebase or Cloudinary packages before Phase 2 and Phase 4 respectively.

## Rendering and caching rules
- Public pages are Server Components. Published content is read through cached functions (`use cache` + `cacheTag("published")`). Publish and rollback call `updateTag`/`revalidateTag` after the pointer switch.
- Anything that reads `cookies()`/`headers()` (admin, preview) is dynamic and sits behind `<Suspense>`.
- Client Components only for interaction (nav menu, filter, theme toggle, language switch, forms, editor, drag and drop, analytics beacon).
- Public page components are presentational and receive data through props. Preview reuses them with draft data.

## Code rules
- Strict TypeScript, no `any`. Explicit types for all content models. Zod schemas are the single source of truth; infer types from them.
- Server-only modules start with `import "server-only"`. Firebase Admin, Cloudinary secret use, and Firestore access live only in `src/lib/firebase`, `src/lib/cloudinary`, `src/repositories`.
- UI never queries Firestore. UI calls services; services call repositories (interfaces). Mock and Firestore implementations satisfy the same interface.
- Server Actions and Route Handlers: authenticate, authorize, validate with Zod, then act. Return typed results, never raw errors.
- Logging: structured, no tokens, cookies, emails, secrets or full request bodies.
- Environment variables: validated once at startup in `src/lib/env.ts`. Missing config produces a clear "not configured" state, never a crash with secrets in the message. Only `NEXT_PUBLIC_*` values are browser-visible, and they must be non-secret.
- `.gitignore` ignores `.env*`; add `!.env.example` so the example file is committed.

## Commands
`npm run dev` (user runs manually), `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm run test` (Vitest, single run), `npm run test:e2e` (Playwright). Never start long-running servers from the agent shell.
