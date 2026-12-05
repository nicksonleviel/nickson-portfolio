# SEO guide, in plain language

## What SEO is

SEO means "search engine optimization": making it easy for Google and similar sites to find your website, understand it, and show it well in results. It is also what decides how a link to your site looks when you paste it into WhatsApp, LinkedIn or Slack.

For a portfolio the goal is simple: when a recruiter searches your name, your site should appear, with a clear title and description, and a link to it should look good when shared.

## How a search result is made

A search result has three parts. Each one comes from your site:

1. **Title:** the blue link. It comes from the page's **search title**.
2. **Address:** the web address of the page.
3. **Description:** the two grey lines below. It comes from the page's **search description**.

When you share a link, chat apps show a card with a title, a description and an image. That is the **sharing preview**, and it uses the same title and description plus the **social sharing image**.

## What this site does for you automatically

You do not need to do anything for these. They are built from what you publish:

| Feature | What it does |
|---|---|
| **Page titles and descriptions** | Every page gets one, built from your name, title, introduction and project summaries when you leave the SEO boxes empty |
| **Sitemap** (`/sitemap.xml`) | A list of every public page in both languages, so search engines find them quickly. Hidden projects and pages that are not set up are left out |
| **robots.txt** | Tells search engines to ignore the admin and API, and to ignore Vercel test copies of the site |
| **Canonical link** | Tells search engines which address is the main one for a page, so copies do not compete |
| **Language alternates** (hreflang) | Tells search engines that `/about` and `/id/about` are the same page in two languages, so each visitor gets the right one |
| **Sharing preview** | Title, description and image for WhatsApp, LinkedIn, X and others |
| **Structured data** | A hidden, machine-readable summary: you as a Person (name, job title, links) and each project as a creative work. Only facts you entered are included. Your email and phone are never included |
| **Drafts and the preview are hidden** | The admin preview is marked "do not index" and needs your sign-in |

## What you should fill in

Open **SEO** in the sidebar.

### Site-wide
- **Title template:** how page titles end. `%s | Your Name` turns the page title "Projects" into "Projects | Your Name". Keep it short.
- **Default description:** one or two sentences that describe the site, about 150 characters. Used for any page that has no description of its own. Write only what is true.
- **Social sharing image:** an image of 1200 x 630 pixels (landscape) shown when someone shares your link. A clean image with your name works well. If you leave it empty, a project's thumbnail is used for that project and other pages share without an image.

### Per page (Home, Projects, About, Contact, Resume)
You can leave all of these empty and the site generates good values. Fill them in only when you want to control the exact wording.

- **Search title:** around 50 to 60 characters. Put what the page is, then your name. Example: "iOS Developer Portfolio - Your Name".
- **Search description:** around 120 to 160 characters. Say what the visitor will find. Do not repeat the title and do not stuff keywords.
- **Canonical URL:** leave it empty. Use it only if the same page is published at another address and you want search engines to prefer that one.

### Per project
Open the project, then the **SEO** tab. Empty boxes use the project title and summary. A project thumbnail becomes the sharing image.

## Good habits that matter more than any setting

1. **Write real content.** Search engines reward pages that explain something clearly. A project case study with the problem, your role and what you learned is worth more than any tweak.
2. **Use your real name in the profile.** People search for names. Your name is in the home page title and in the structured data.
3. **Write alt text for images** in the Media library. It helps accessibility and image search.
4. **Keep addresses stable.** Changing a project's URL slug breaks links people already have.
5. **Add both languages for the pages that matter.** Indonesian visitors searching in Indonesian will find the Indonesian version.
6. **Do not exaggerate.** Search engines and recruiters both notice empty claims.

## After you publish: tell Google (one time)

Search engines find sites on their own, but this speeds it up.

1. Open https://search.google.com/search-console and add your site. Using the URL prefix option with your full address is the simplest.
2. Verify ownership. The easiest method on Vercel is the DNS or HTML tag method that Search Console shows. If you use the HTML tag method, tell me and I will add it for you.
3. Open **Sitemaps** and enter `sitemap.xml`.
4. Optional: use **URL Inspection** on your home page and click **Request indexing**.

It can take days or a few weeks to appear. That is normal. A brand-new `vercel.app` address ranks lower than your own domain, so consider a custom domain later.

## How to check your work

- Open `/sitemap.xml` and `/robots.txt` on your site.
- Paste your home page link into WhatsApp or LinkedIn and look at the preview.
- Search `site:your-address` on Google to see which pages are indexed.
- Google's Rich Results Test (search for it) can read the structured data on a page.
