# Feature summary

Everything added to the portfolio in the seven phases, in plain language. To check it yourself, use [test-cases.md](test-cases.md).

## At a glance

| Phase | What it added | Where you see it |
|---|---|---|
| 1 | Automatic tests, GitHub checks and bug fixes | GitHub Actions, the whole site |
| 2 | Focus views, focus tags and app details | Admin |
| 3 | Focus links and tracked application links | `/?focus=ios`, Admin > Application links |
| 4 | App showcase and Smart App Banner | Project pages |
| 5 | Private JSON API | `/api/v1/content` |
| 6 | Design refresh and motion | The whole public site |
| 7 | Interactive phone | Home page hero |

## Phase 1: tests, CI and bug fixes

**Checks that run by themselves.** Every push to GitHub runs the type check, lint, all tests, a production build and browser tests. No passwords or keys are needed for it.

| Kind | Count | What it covers |
|---|---|---|
| Unit | 186 | Rules, permissions, links, API output, old content still loading |
| Firestore | 20 | Publishing, rollback and tracked links, on a local test database |
| Browser | 19 | The site and admin in a real browser, with sample content |

**Bugs fixed**
- **Discard draft** permanently deleted hidden projects. It now keeps them.
- The **language switch** gave a 404 when an English page was opened directly.
- The top of each page was **invisible until JavaScript loaded**. The text now appears straight away, even without JavaScript.
- The hero info panel was **cut off on small phones**.
- The **Subtle** and **Normal** animation settings did the same thing. They now differ.
- A second hero option that looked identical to the first was removed from the menu.

**Safety for your content.** Frozen copies of older content are tested on every run, so a new field cannot break your live site or an old version.

## Phase 2: new admin fields

- **Focus views** page: one entry for each kind of role, with its own optional title, description and introduction. It starts with iOS Developer and Software Engineer. You can add, reorder and delete them.
- **Focus tags** on projects (Details tab) and next to each skill.
- **App showcase** tab on every project: App Store link, TestFlight link, screenshots, device frame and demo video. The app icon was added in phase 7.

## Phase 3: focus links and application links

**Focus links**, such as `/?focus=ios`
- Show that role's hero text, and put matching projects and skills first.
- Never hide anything. Everything else moves down.
- Work on the home, Projects and About pages, and stay on while someone browses or changes language.
- An unknown focus shows the normal site. Search engines are pointed to the normal pages.

**Application links**, such as `/?focus=ios&ref=k7f3qd`
- You create one for each application, with a name only you can see.
- The admin shows the visits, the day of the last visit and which projects were opened.
- Only codes you created are counted. There are no cookies, and no names or IP addresses are stored.
- Visitors whose browser asks not to be tracked are skipped.

## Phase 4: app showcase

- **Store buttons** under the project summary, only for the links you filled in.
- **App preview** with the demo video first, then your screenshots, in frames with the shape of a real iPhone or iPad. Other image shapes are centred in the frame, and wide images turn it on its side.
- **Smart App Banner** in Safari on iPhone and iPad, for projects with an App Store link. Apple offers none for TestFlight apps.
- **All videos are delivered as MP4**, because iPhone recordings (MOV) do not play in every browser.

## Phase 5: private JSON API

- `GET /api/v1/content` returns your published content, in English or Indonesian.
- It only answers with your secret key. Without a key in the settings it does not exist (404).
- It never returns drafts, hidden projects, application links or analytics.
- It includes your email and phone when they are on your public contact page.
- Setup, every field and a Swift example are in [api.md](api.md).

## Phase 6: design refresh and motion

Your colours and layout stayed the same.

- **Buttons and pills** press in and spring back.
- **Mouse details:** a soft light follows the mouse, and project cards lean towards it.
- **Sliding highlight** in the navigation, project filter and skills filter.
- **Card to page:** a project's card image grows into the large image on its page, and back with **Back to projects**.
- **Case study index** marks the section being read.
- **Copy buttons** for email and phone. The normal links still work.
- **Text:** the name rises in word by word, and links have new underline effects.
- **Bug fixed:** pages opened directly with a focus link first loaded with no selected menu item and a wrong language link.

**Admin > Appearance > Animation intensity** controls it, and **Off** removes the movement. Visitors whose device asks for less motion get the calm version.

## Phase 7: interactive phone

A small working phone in the home page hero, switched on with **Admin > Appearance > Hero visual > Interactive phone**.

- Your visible projects are its apps, up to eight, in your project order. With a focus link, matching projects come first.
- Tapping an icon springs the app open. Close it with the bar at the bottom, a swipe up, or Escape.
- iPhone screenshots fill the screen (the first five). Move between them with the arrows, or by dragging or swiping. Other projects show their thumbnail or icon, with the summary and technologies. Every app links to its case study.
- The dock has your skills, your contact details (email, phone number and links) and, when visitors may switch, light or dark mode for the phone only. The switch in the navigation bar changes the whole site and the phone.
- The pill at the top reacts: "Tap an app", the opened app, "Email copied", "Light mode".
- The app icon is set on the project's **App showcase** tab. Without one, the phone shows the first letters of the title.

## Gallery, accessibility and recognition

- **App Preview:** on laptops, three or four iPhone screenshots side by side; on phones, and for iPad and website screenshots, one in focus with the neighbours dimmed and blurred. Swipe, drag, arrows, dots, keyboard, and a full-screen view. Device frames follow the screenshot's shape.
- **Project page:** facts, technologies and links in labelled rows, highlights and outcomes, and a link to the next project.
- **Certifications and awards:** a new admin page and a public section, with a privacy check before a picture can be added.
- **Accessibility:** a menu with increased contrast (also follows the device setting) and read aloud in the device's own voice. Automated checks run with the browser tests.
- **Screen readers and keyboard:** named controls, links that say they open a new tab, decoration that is not read out, spoken filter results, arrow keys on the skill tabs, and focus that follows you to each new page.
- **Uploads:** every image picker can upload directly, and the file joins the media library.

## Decisions made along the way

| Decision | Reason |
|---|---|
| Focus links reorder and never hide | You asked for it, and visitors still see all your work |
| Application links are stored apart from your content | Publishing, rollback and the API can never reveal where you applied |
| Random link codes by default | Visitors can see the code in the address |
| The API needs a key | You wanted it open only to you |
| No replaced cursor and no forced scrolling | They often annoy visitors and make a site harder to use |
| No separate resume for each focus | Not decided yet, so not built |

## Before it all works on the live site

1. **Deploy first, then edit.** An older admin does not know the new fields, so saving there could erase them.
2. **Privacy notice:** Settings > **Insert suggested text**, save and publish. Do this before sending an application link.
3. **Tag** projects and skills, and fill in the hero text for each focus.
4. **Apps:** add icons, screenshots, demo videos and store links.
5. **Phone:** Appearance > Hero visual > **Interactive phone**.
6. **API (optional):** set `CONTENT_API_KEY` in Vercel and redeploy.
7. **Page titles:** SEO > Title template, for example `%s | Your Name`.

## Not tested yet

These need your live site or a real device:

- Safari, and any real iPhone or iPad
- VoiceOver, NVDA, Narrator and TalkBack: the tests check names, structure and focus, not what a screen reader says
- The Smart App Banner
- Playing a real demo video
- Read aloud with real voices: the tests only check what is sent to the speech engine
- Uploading from a picker to real Cloudinary: the tests use prototype mode
- Application link counts on Vercel
- The Swift example in [api.md](api.md), which was never compiled

## Where the code is

| Part | Files |
|---|---|
| Focus views | `src/lib/content/focus.ts`, `src/proxy.ts`, `src/app/(public)/[locale]/focus/` |
| Keeping the focus in links | `src/components/public/site-link.tsx` |
| Application links | `src/features/links/`, `src/lib/analytics/ref.ts` |
| App showcase | `src/components/public/app-showcase.tsx`, `src/features/projects/app-showcase-editor.tsx` |
| JSON API | `src/app/api/v1/content/route.ts`, `src/lib/api/` |
| Motion | `pointer-effects.tsx`, `sliding-pill.tsx`, `project-image-transition.tsx`, `section-index.tsx` and `copy-button.tsx` in `src/components/public/`, and `src/app/globals.css` |
| Interactive phone | `src/components/public/hero-phone.tsx` |
| Tests and CI | `tests/`, `.github/workflows/` |
