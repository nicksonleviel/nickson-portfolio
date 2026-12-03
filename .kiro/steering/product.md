---
inclusion: always
---

# Product: Personal Portfolio + Private Admin CMS

Source of truth for scope: `.kiro/specs/portfolio-cms/requirements.md`. If this file and the spec disagree, the spec wins and this file must be corrected.

## Purpose and audience
- Personal portfolio for **internship and full-time recruiters**.
- Owner's identity: **Primary = iOS Developer** (native iOS). **Secondary = Software Engineer and AI Engineer.**
- iOS must stay the primary identity in the hero, titles, metadata, structured data and ordering of skill categories. Never position the owner as a designer, product manager, UX/UI designer or product strategist. Design work may appear inside project descriptions only.

## Honesty rules (hard rules)
- Never invent: names, projects, jobs, education, certifications, metrics, awards, testimonials, company names, emails, social accounts, achievements.
- `[FULL NAME]` is an internal placeholder only. It must never render on a production page. If a required field is empty, hide the section or show an intentional empty state, never placeholder text.
- Contact methods, social links, resume button and status badge render only when configured. No broken or empty links.
- Demo or fixture content exists only under `src/dev/` and only loads when `NODE_ENV !== "production"` and `CONTENT_SOURCE=mock`. A production build must refuse to start with mock content selected.
- Initial real projects will be Apple Developer Academy projects. The admin supplies all text later.

## Public site
Routes (English at root, Indonesian under `/id`, every route has a locale equivalent): `/`, `/projects`, `/projects/[slug]`, `/about`, plus Resume and Contact (see spec for the confirmed route decision).
- English default, Indonesian via language switch that preserves the current page. Missing Indonesian field falls back to English.
- Hide any optional section that has no published content. Hide project categories with no published projects.

## Admin
Single administrator. Routes: `/admin/login`, `/admin`, `/admin/profile`, `/admin/projects`, `/admin/experience`, `/admin/education`, `/admin/skills`, `/admin/media`, `/admin/resume`, `/admin/appearance`, `/admin/analytics`, `/admin/settings`. Admin UI language: English.

## Content workflow (core invariant)
Editing never changes the public site. Flow: edit draft, save draft, preview (admin-only), publish (creates immutable version), rollback (moves active-version pointer). The public site reads only the active published version.

## Analytics
First-party, aggregate counts only, admin-only. Never call page views "unique visitors". No personal identifiers, no raw browsing history, no third-party trackers.

## Phases
0 Foundation, 1 Design system + public site + admin UI prototype (mock data), 2 Firebase auth + Firestore CRUD, 3 Draft/preview/publish/rollback, 4 Cloudinary media, 5 Analytics + SEO + a11y + tests + deployment docs. Do not start a phase until the previous phase's acceptance criteria in `tasks.md` are met and the user has approved. Never claim a feature is complete if it only has a mock implementation.
