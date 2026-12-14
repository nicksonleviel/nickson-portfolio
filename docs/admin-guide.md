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
- **Contact details:** email, phone, location. Only the ones you fill in appear.
- **Social links:** choose the network and enter the URL and your account name. Visitors see the network name ("GitHub"), not your account name, in the hero row.

### Projects and Side projects
- **New project** starts hidden. Switch on **Visible to visitors** and publish when ready.
- **Details tab:** title, URL slug, category, year, description, role, links, technologies, thumbnail, featured on home.
- **Case study tab:** add, reorder, hide and delete sections. Each section holds blocks: rich text, code, metrics, links, image, gallery and video. Only sections with content are shown publicly.
- **SEO tab:** optional search title, description and canonical URL for this project.
- Drag the handle (or focus it and press Space, then the arrow keys) to reorder. Order applies to the public gallery.
- **Duplicate** creates a hidden copy. **Delete** removes it from the draft only. If it was published it stays live until you publish again, and a rollback restores it.
- **Categories** are managed at the bottom of the Projects page. A category appears in the public filter only when it has a published project, and a category in use cannot be deleted.
- **Side projects** use the same editor. The type only decides which admin list shows the project. Both appear in the public gallery.

### Experience, Education and Skills
Add entries with the button on each page. Each entry has a **Show on homepage** switch. The About page lists all entries. Drag to reorder.

### Resume
Upload a PDF for English and, optionally, Indonesian. Preview it, replace it or remove it. The **Resume** link and download appear on the public site only when a resume is published. Indonesian visitors get the Indonesian file when it exists, otherwise the English one.

### Media library
Upload images and videos, search, open an asset to see its details and write alt text in both languages. An asset used by the draft or the live site cannot be deleted. An asset used only by older versions asks for confirmation. Deleting also removes the file from Cloudinary.

Write meaningful alt text. It is read aloud by screen readers and used by search engines.

### Appearance
Choose a color preset or a custom accent color, dark or light mode, whether visitors get a theme switch, and the background effects (grid, grain, motion). The admin itself always uses the default dark theme. Appearance changes follow the normal draft, preview and publish flow.

### SEO
See [seo-guide.md](seo-guide.md).

### Analytics
Page views for the last 7 or 30 days, a daily chart, the most visited pages and the five most viewed projects. See [analytics-and-privacy.md](analytics-and-privacy.md).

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
| Resume upload says Cloudinary blocks PDFs | Enable PDF delivery in Cloudinary under Settings > Security |
| A change is not visible on the live site | You saved the draft but did not publish |
