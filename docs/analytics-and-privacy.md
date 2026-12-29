# Analytics and privacy

The site has a small built-in page-view counter. It exists to answer three questions: which pages get read, which projects get the most attention, and whether a link sent with a job application was opened. It is not an analytics platform.

## What is counted

When a visitor opens a public page, the browser sends one small message with the page path, for example `/projects/my-app`. The server adds **one** to a daily counter for that page. The counters live in Firestore, one document per day (UTC), at `analyticsDaily/YYYY-MM-DD`:

```
total: 42
pages:    { home: 20, projects: 12, about: 6, contact: 2, resume: 2 }   // resume = the CV page, /cv
projects: { my-app: 7, other-app: 5 }
```

English and Indonesian views are added together. A page view is **not** a unique visitor. The same person reloading counts again.

## Application links

A link created on the admin's **Application links** page carries a code, such as `/?focus=ios&ref=k7f3qd`. When a visitor arrives through it, the browser sends the code along with each page path until the tab is closed or reloaded. The server adds to that link's totals, at `applicationLinks/{code}`:

```
label: "Company, role"   focus: "ios"   locale: "en"   createdAt: ...
visits: 3   lastVisit: "2026-01-31"   projects: { my-app: 2 }
```

- `label` is only shown in the admin. It is never sent to visitors.
- Links are stored apart from the site's content, so they are never part of a published version.
- Only codes you created are counted. Any other `?ref=` is ignored and stored nowhere.
- These are totals, with no list of visits and no times. But a link sent to one person does tell you that someone with that link opened it. That is why the privacy notice mentions it.
- Opening the same link twice counts as two visits. So does testing it yourself.

## What is never stored

- No cookies, and nothing is stored in the visitor's browser.
- No IP address, browser or device details, location, or referrer.
- No account, email, name or any identifier, and no history of individual visits.
- No third-party trackers and no advertising code.

The IP address is used for a moment in server memory, hashed with a random salt that changes on every restart, to stop one client from flooding the counter. It is never written to the database or to logs.

## What is not counted

- The admin dashboard and draft previews.
- Search-engine crawlers, link-preview fetchers, scripts and headless browsers (detected from their user agent).
- Visitors whose browser sends **Do Not Track** or **Global Privacy Control**.
- Anything that is not a real public page. Only the five fixed pages and the public projects have counters, so no junk keys can be created.
- Anything while analytics is switched off in **Settings**, or while nothing is published.
- Development: the browser code does nothing outside a production build.

## Abuse protection

- The collector accepts only requests from the site's own origin.
- Each client is limited to 40 events a minute, and each server instance stops after 5,000 events a day.
- The request body is tiny and validated. Every rejection answers `204` so the endpoint reveals nothing.

These limits are deliberately simple. A determined attacker can still inflate counts, which is acceptable for a portfolio counter.

## Who can see the numbers

Only the signed-in administrator, on the **Analytics** page. There is no public endpoint that returns counts, and Firestore rules deny all browser access.

## The privacy notice

**Settings > Privacy notice** controls the text in the site footer's Privacy dialog. Use **Insert suggested text** to fill both languages with wording that matches this document. If you change how the analytics works, change the notice as well. Never describe it as "unique visitors".

## Turning it off

**Settings > Count page views**. Publish afterwards. The beacon is removed from every page and the endpoint ignores requests.
