# Admin guide

The dashboard lives at `/admin` (for example `https://your-site.vercel.app/admin`). There is no link to it from the public site. Sign in with the one administrator account.

## The one rule: nothing is public until you publish

Everything you save goes to a **draft**. Visitors only ever see the **published version**. The workflow is:

1. **Save draft** on any page. Nothing public changes.
2. **Preview** (top bar) opens the whole site using your draft. Only you can open it.
3. **Publish** creates a new numbered version and makes it live.
4. **Restore** on the **Publishing** page makes an older version live again. Your draft is not changed.

The top bar shows how many changes are unpublished and which version is live.

## Languages

Every text field has an English box and an Indonesian box. If the Indonesian box is empty, visitors see the English text. English is required. Indonesian is optional.

## What you must fill in before publishing

The publish dialog lists anything blocking you:

- **Profile:** full name, professional title (English) and introduction (English).
- **Settings:** website name.
- **Projects:** every visible project needs an English title and an English description, and a category that still exists.
- **Appearance:** colors must keep readable contrast.

Warnings, such as missing Indonesian text, do not block publishing.

## Pages in the sidebar

### Profile
- **Identity:** full name, professional title, **Secondary description** (shown as one line under the title and as the "Domain" card on the hero graphic, so keep it short), short introduction, biography.
- **Hero:** the status badge (text, dot color, on or off) and the portrait. The badge is a status label such as "Live now". It is **not** a statement about job availability.
- **Availability:** optional, separate from the badge. Shown in the contact section only when switched on and filled in. Write exactly what is true.
- **Contact section:** optional heading and text above your contact details.
- **Contact details:** email, WhatsApp number, WeChat ID and location. Only the ones you fill in appear. The number opens a WhatsApp chat. The WeChat ID is shown with a copy button, because WeChat has no web link that opens a chat. The location is not shown in the Contact section, only in the JSON API.
- **Social links:** choose the network and enter the URL and your account name. Visitors see the network name ("GitHub"), not your account name, in the hero row.

### Projects and Side projects
- **New project** starts hidden. Switch on **Visible to visitors** and publish when ready.
- **Details tab:** title, URL slug, category, year, description, role, links, technologies, thumbnail, featured on home.
- **List heading** (Details tab > Presentation): renames the **Technologies** list on that project, for example to **Skills** for a project with no code. Empty shows Technologies.
- **Case study tab:** add, reorder, hide and delete sections. Each section holds blocks: rich text, code, metrics, links, image, gallery and video. Only sections with content are shown publicly.
- **Focus** (Details tab): the roles this project is most relevant for. See Focus views below.
- **App showcase tab:** for iPhone apps, iPad apps and websites (**Show as** chooses the frame). App Store link, TestFlight link, app icon, screenshots, device frame and demo video, all optional. Upload them right there (see **Adding images** below) and use **Describe** to write their alt text. Use plain screenshots with no device around them. Each screenshot has an optional **Caption**, shown under it.
  - The project page shows the demo video first, then the screenshots in your order, each in a frame with the shape of a real iPhone or iPad. An image or video with another shape is shown whole, in the centre. Files that are wider than tall turn the frame on its side by themselves.
  - iPhone screenshots are a swipeable row, and long ones scroll inside the frame. iPad screenshots are a grid. Website screenshots sit in one row on larger screens. Visitors can open any of them full screen and zoom in.
  - The store buttons appear under the project summary.
  - With an **App Store link**, Safari on iPhone and iPad also shows Apple's Smart App Banner at the top of that project page. TestFlight apps cannot have one.
  - Anything left empty is simply not shown. A project with screenshots but no thumbnail skips the placeholder image.
- **SEO tab:** optional search title, description and canonical URL for this project.
- Drag the handle (or focus it and press Space, then the arrow keys) to reorder. The Projects page lists side projects too, marked **Side project**, so this one order applies to the whole public gallery.
- **Duplicate** creates a hidden copy. **Delete** removes it from the draft only. If it was published it stays live until you publish again, and a rollback restores it.
- **Categories** are managed at the bottom of the Projects page. A category appears in the public filter only when it has a published project, and a category in use cannot be deleted.
- **Side projects** use the same editor. The Side projects page lists only them. Both kinds appear in the public gallery, in the order set on the Projects page.

### Experience, Education and Skills
Add entries with the button on each page. Each entry has a **Show on homepage** switch. The About page lists all entries. Drag to reorder.

On the Skills page, skills are grouped. Drag a skill to reorder it or move it to another group, or sort a group. Highlight a focus next to a skill to mark it as relevant for that role. **Languages** at the bottom of the page lists the languages you speak and your level, shown beside the skills on the public site.

### Focus views
One version of the site for each kind of role you apply for. It starts with **iOS Developer** (`ios`) and **Software Engineer** (`software`), and you can add more.

- **Link code:** the part after `?focus=` in a link. It cannot be changed once added, so links you already sent keep working.
- **Hero text:** optional title, secondary description and introduction for that role. Empty fields use your profile.
- **What visitors see:** `?focus=ios` on the home, Projects or About page uses that hero text and puts the tagged projects and skills first. Everything else stays visible below them. The focus stays on while they browse the site.
- **Featured work** on the home page still shows only featured projects, at most three. Mark a project as featured if it should appear there for a role.
- **Preview** (eye button): your saved draft with that focus.
- **Deleting a focus** does not delete projects or skills. Their tag is simply ignored.

### CV
Upload a PDF for English and, optionally, Indonesian. Preview it, replace it or remove it. The **CV** link, the `/cv` page and the download appear on the public site only when a CV is published. Old `/resume` links redirect to `/cv`. Indonesian visitors get the Indonesian file when it exists, otherwise the English one.

### Adding images and videos

Every place that takes an image has **Upload** beside **Choose**. Upload a file there, or drop it onto the picker: it is added to the Media library and used straight away. Screenshots and galleries take several files at once. **Describe** adds the English and Indonesian alt text on the spot. An upload is kept in the library at once; where it is used is kept only when you save. Videos can be uploaded only when Cloudinary is set up.

### Highlights and outcomes

On a project's **Details** tab. A highlight is a short figure and what it measures (for example `#1` and "Paid productivity apps"). Outcomes are what came of the project, one per line, in English and Indonesian. The section appears on the project page only when something is filled in.

### Certifications

Title, issuer, month received, an optional https verification link and an optional picture. Before adding a picture, cover ID and serial numbers, QR codes, signatures, date of birth, address, phone number and other people's names, and check that the issuer allows sharing. Anyone can download a published picture, and removing it from a certificate does not delete it from the Media library. The admin asks you to confirm you checked.

### Media library
Upload images and videos, search, open an asset to see its details, where it is used, and write alt text in both languages. Select one or more assets to delete them. An asset used by the draft or the live site cannot be deleted. An asset used only by older versions asks for confirmation, because rolling back to those versions would then show it missing. Deleting removes the file from Cloudinary first, then from the library.

Write meaningful alt text. It is read aloud by screen readers and used by search engines.

### Appearance
Choose a color preset or a custom accent color, dark or light mode, whether visitors get a theme switch, whether the Indonesian version is offered (**Offer the Indonesian version**), and the background effects (grid, grain, motion). Light mode gets its own accent, derived from the one you choose, so it stays readable on a light background.

**Animation intensity** controls all movement on the public site. Normal has the strongest entrances and card tilt. Subtle keeps the same details but smaller. Off removes the entrances, the light behind the mouse, the card tilt, the sliding highlights and the image animation between a project card and its page. Visitors who ask their device for less motion always get the calm version.

The admin itself always uses the default dark theme. Appearance changes follow the normal draft, preview and publish flow.

**Hero visual > Interactive phone** shows a small working phone on the home page. Each visible project is an app on it, in your project order, up to eight. With a focus link, the matching projects come first.
- **App icon:** add it in the project's App showcase tab. Without one, the phone shows the first letters of the title. The name under the icon is the project title, so short titles look best.
- **Inside an app:** iPhone screenshots fill the screen (the first five). Other projects show the thumbnail, the summary and the technologies. Every app links to its case study.
- **Dock:** your skills, your email, WhatsApp number and social links, and a light or dark switch for the phone only, when visitors may change the mode. The switch in the navigation bar changes both.
- **Portrait:** it appears small at the top of the phone. The About page keeps the large one.

### SEO
See [seo-guide.md](seo-guide.md).

### Analytics
Page views for the last 7 or 30 days, a daily chart, the most visited pages and the five most viewed projects. See [analytics-and-privacy.md](analytics-and-privacy.md).

### Application links
One private link per job application. Enter a name only you see, choose a focus and a language, and send the link that is created. The page then shows how often it was opened, the day of the last visit, and which projects were viewed.

- Links work immediately. They are not part of the draft and need no publishing.
- The code is visible in the address, so leave it empty for a random one instead of using the company's name.
- To open a specific page, add the query to that page's address, for example `/projects/my-app?focus=ios&ref=k7f3qd`.
- Before you send the first link, open **Settings**, choose **Insert suggested text** for the privacy notice, save and publish. The notice then mentions these links.

### Settings
Website name, the analytics switch and the privacy notice. Use **Insert suggested text** to fill the privacy notice with wording that matches how the analytics works.

### Publishing
- **Publish** (also in the top bar) validates the draft, writes a new version, verifies it, and only then makes it live.
- **Hidden projects are left out** of the published version.
- **Version history** lists every published version. **Restore** makes one live immediately.
- **Discard draft** resets the draft to the live version. Unpublished edits and new visible projects are lost, and this cannot be undone. Hidden projects that are not live are kept.

If a publish fails, the live site is not changed and the failed attempt is not listed.

## Signing out

Use **Sign out** at the bottom of the sidebar. It ends your session on the server, not only in the browser.

## Troubleshooting

| Problem | What to do |
|---|---|
| The public site says "This site is being set up" | Nothing has been published yet. Fill in the Profile and Settings, then publish |
| Publish is greyed out | Open the publish dialog or the Publishing page and fix the listed items |
| "Your session has expired" | Sign in again |
| CV upload says Cloudinary blocks PDFs | Enable PDF delivery in Cloudinary under Settings > Security |
| A change is not visible on the live site | You saved the draft but did not publish |
