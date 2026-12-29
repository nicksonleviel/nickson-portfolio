# Manual test cases

A checklist for testing every feature from [feature-summary.md](feature-summary.md) yourself. Tick a box when the result matches **Expect**. If it does not, write the test number and what happened in the table at the end.

- **Part A** runs on your computer with sample content. Nothing reaches your live site or database.
- **Part B** needs the deployed site or a real device.

Short on time? Do the tests marked **(key)** first.

## Start the sample site

Run this in the project folder, then open http://localhost:3000. The admin is at http://localhost:3000/admin and needs no sign-in.

```powershell
$env:CLOUDINARY_CLOUD_NAME=" "; $env:CONTENT_SOURCE="mock"; npm run dev
```

- The admin must show a **Prototype** badge. If it does not, stop: you are on your real content.
- The first part of the command keeps uploads on your computer. Without it, files you upload go to your real Cloudinary account.
- Everything resets when you stop the server with Ctrl+C. Restart it whenever you want the original sample content back.
- The first visit to each page is slow, because it is being built.
- Close the terminal when you are finished, so the settings do not stay active.

"Publish" below means: **Publish** in the top bar, then **Publish now**.

---

# Part A: on your computer

## 1. Basics and bug fixes

- [ ] **1.1 Language switch (key).** Open http://localhost:3000/projects directly and click **ID**.
  **Expect:** `/id/projects` opens in Indonesian, not a 404, and no error message. **EN** brings you back. If you chose light mode first, it stays on.
- [ ] **1.2 Hidden projects survive a discard (key).**
  1. Projects > **New project**. Enter a title and a short description, and **Save draft**. It starts hidden.
  2. Open **Sample iOS App**, change its title and save.
  3. Publishing > **Discard draft** > **Discard changes**.

  **Expect:** your hidden project is still in the list, and Sample iOS App has its old title.
- [ ] **1.3 Without JavaScript.** In Chrome, press F12, then Ctrl+Shift+P, choose **Disable JavaScript** and reload the home page.
  **Expect:** all text and the navigation bar are visible, and the links work. The light behind the mouse, the light/dark switch and the phone need JavaScript, so they do nothing. Switch JavaScript back on afterwards.
- [ ] **1.4 Small screen.** Press F12, then Ctrl+Shift+M, set the width to 375 and look at the home, Projects, About and a project page.
  **Expect:** nothing is cut off and the page does not scroll sideways.
- [ ] **1.5 Unknown page.** Open `/projects/does-not-exist`.
  **Expect:** a "not found" page.

## 2. Focus views

- [ ] **2.1 Matching work comes first (key).** Open `/projects`, then `/projects?focus=software`.
  **Expect:** the normal page starts with Sample iOS App. The focused page starts with Sample On-Device ML Project and has Sample iOS App last. Both show the same number of projects.
- [ ] **2.2 Skills too.** Open `/?focus=software` and look at **Core stack**.
  **Expect:** Swift, Python, TypeScript, Git and GitHub Actions come first. The others follow.
- [ ] **2.3 Focus stays on.** From `/?focus=software`, click About, then Projects, then **ID**.
  **Expect:** the address keeps `?focus=software` every time.
- [ ] **2.4 Own hero text (key).**
  1. Focus views > Software Engineer: enter "Software Engineer" as the English **Professional title**, save and publish.
  2. Open `/?focus=software`, then `/`.

  **Expect:** only the focused page shows the new title.
- [ ] **2.5 Preview before publishing.** Change the title again and save, but do not publish. Click the eye button on that focus.
  **Expect:** the preview shows the new title. `/?focus=software` still shows the old one.
- [ ] **2.6 Unknown focus.** Open `/?focus=nothing`.
  **Expect:** the normal home page.
- [ ] **2.7 Add a focus and tag with it.**
  1. Focus views: add "AI Engineer" with the code `ai`, and save.
  2. Open Sample Backend Service. On **Details > Focus**, highlight AI Engineer and save.
  3. Publish, then open `/projects?focus=ai`.

  **Expect:** Sample Backend Service is first.
- [ ] **2.8 Tag a skill.** Skills: highlight AI Engineer next to Core ML, save, publish, and open `/?focus=ai`.
  **Expect:** Core ML is the first skill.
- [ ] **2.9 Delete a focus.** Delete Software Engineer, save, publish, and open `/?focus=software`.
  **Expect:** the normal site, with no error. No project or skill was deleted.

## 3. Application links

The counting itself only works on the live site. See B2.

- [ ] **3.1 Create a link (key).** Application links: enter the name "Example company", choose the iOS Developer focus, leave **Link code** empty and click **Create link**.
  **Expect:** a link such as `/?focus=ios&ref=h85x58`, with **Not opened yet**.
- [ ] **3.2 Copy and open it.** Click **Copy**, and paste the link in a new tab.
  **Expect:** the focused home page opens. "Example company" appears nowhere on it.
- [ ] **3.3 Own code and language.** Create a link with the code `test-123` and Indonesian.
  **Expect:** the address contains `/id` and `ref=test-123`.
- [ ] **3.4 Same code twice.** Create another link with `test-123`.
  **Expect:** an error, and the first link is unchanged.
- [ ] **3.5 Delete.** Delete a link.
  **Expect:** it asks first, then the link disappears from the list.
- [ ] **3.6 Privacy text.** Settings > **Insert suggested text**.
  **Expect:** the English text mentions links sent with a job application. Nothing is public until you save and publish.

## 4. App showcase

- [ ] **4.1 Project page of an app (key).** Open `/projects/sample-ios-app`.
  **Expect:** two store buttons under the summary, and an **App preview** with five screenshots in iPhone frames.
- [ ] **4.2 Scroll the screenshots.** Swipe or drag sideways. In a narrow window, also click a dot.
  **Expect:** it moves smoothly and settles on a screenshot.
- [ ] **4.3 Project that is not an app.** Open `/projects/sample-web-service`.
  **Expect:** no store buttons and no App preview.
- [ ] **4.4 Wrong link.** In Sample Backend Service > **App showcase**, enter `https://example.com` as the App Store link and save.
  **Expect:** an error that explains which link to use. Nothing is saved.
- [ ] **4.5 Your own screenshots.**
  1. Media library: upload two small PNG or JPG screenshots (up to 3 MB each in sample mode).
  2. Sample Backend Service > App showcase: add both and choose the **iPad** frame. Save and publish.

  **Expect:** its project page shows them in frames with the shape of a real iPad. An image with another shape is shown whole, in the centre, with black around it. An image that is wider than tall turns the frame on its side by itself.
- [ ] **4.6 Smart App Banner code.** Open `/projects/sample-ios-app`, press Ctrl+U and search for `apple-itunes-app`.
  **Expect:** found, with `app-id=123456789`. It is not in the source of `/projects/sample-web-service`. You cannot see the banner itself on a computer: only Safari on an iPhone or iPad shows it. See B3.4.

## 5. JSON API

Stop the server, then start it with a test key. This key is only for your computer:

```powershell
$env:CONTENT_API_KEY="test-key-for-my-own-computer-only-123456"; $env:CLOUDINARY_CLOUD_NAME=" "; $env:CONTENT_SOURCE="mock"; npm run dev
```

Run the commands below in a **second** terminal.

- [ ] **5.1 With the key (key).**

  ```powershell
  Invoke-RestMethod "http://localhost:3000/api/v1/content" -Headers @{ Authorization = "Bearer test-key-for-my-own-computer-only-123456" } | ConvertTo-Json -Depth 12
  ```

  **Expect:** your content as JSON. It starts with `version`, `publishedAt` and `locale`.
- [ ] **5.2 Without the key (key).** Open http://localhost:3000/api/v1/content in the browser.
  **Expect:** `Missing or wrong API key`.
- [ ] **5.3 Indonesian.**

  ```powershell
  (Invoke-RestMethod "http://localhost:3000/api/v1/content?locale=id" -Headers @{ Authorization = "Bearer test-key-for-my-own-computer-only-123456" }).projects.title
  ```

  **Expect:** "Contoh Aplikasi iOS" is in the list. Titles without a translation are in English.
- [ ] **5.4 Nothing private.** Look at the list of titles from 5.3.
  **Expect:** "Sample Unpublished Experiment" is missing, because it is only in the draft. It is there after you publish.
- [ ] **5.5 Switched off.** Close both terminals, start the sample site normally and open http://localhost:3000/api/v1/content.
  **Expect:** `Not found`. If you put a real key in `.env.local`, you get the message from 5.2 instead.

## 6. Design and motion

The sample site uses green. Your live site keeps its own colours.

- [ ] **6.1 Buttons.** Press and hold **Explore work**, then move away and let go.
  **Expect:** it shrinks a little and springs back.
- [ ] **6.2 Mouse light and cards (key).** Move the mouse over the home page and a project card.
  **Expect:** a soft light follows behind the page. The card leans towards the mouse and returns when you leave.
- [ ] **6.3 Navigation.** Click through Home, Projects and About. Scroll down before some of the clicks.
  **Expect:** the highlight always slides sideways to the new item.
- [ ] **6.4 Filters.** Use the categories on `/projects` and in **Core stack** on the home page.
  **Expect:** the highlight slides, and the items rearrange smoothly.
- [ ] **6.5 Card to page (key).** On `/projects`, click the card of Sample Backend Service and keep your eyes on its picture. Then click **Back to projects** at the top of the page.
  **Expect:** the picture on the card moves and grows until it is the large picture of the project page, instead of the page simply changing. It takes about half a second. Going back, it shrinks into the card again. Sample iOS App does not do this, because it has no large image. The browser's own Back button does not either.
- [ ] **6.6 Case study index.** Open Sample iOS App in a wide window and scroll down.
  **Expect:** the index on the left marks the section you are reading. Clicking an entry goes there.
- [ ] **6.7 Copy buttons (key).** On `/contact`, click the copy icon next to the email, then paste somewhere.
  **Expect:** "Copied" appears, and `hello@example.com` is pasted. Clicking the address itself still opens your mail app.
- [ ] **6.8 Animation off (key).** Appearance > **Animation intensity** > **Off**, save, publish and reload the home page.
  **Expect:** no light, no leaning cards and no sliding. Everything still works. Set it back to **Normal** and publish.
- [ ] **6.9 Less motion on the device.** In Windows, open Settings > Accessibility > Visual effects, switch **Animation effects** off and reload.
  **Expect:** the same calm version. Switch it back on.

## 7. Interactive phone

- [ ] **7.1 First look (key).** Open the home page and wait two seconds.
  **Expect:** a phone with your current time and one icon for each published project. The pill opens with "Tap an app" and closes again.
- [ ] **7.2 Open and close (key).** Click **Sample iOS App**. Close it with the bar at the bottom, open it again and press Escape, then open it and drag the bar up.
  **Expect:** the app grows out of its icon and shrinks back into it, all three times.
- [ ] **7.3 Screens.** In Sample iOS App, click the arrows on the right and left, then drag the screen sideways with the mouse.
  **Expect:** the screens move one by one and the dots follow. The arrows continue from the last screen to the first, and back.
- [ ] **7.4 Case study.** Click **View case study**.
  **Expect:** the project page opens.
- [ ] **7.5 Project without screenshots.** Open Sample On-Device ML Project.
  **Expect:** its icon, summary and technologies.
- [ ] **7.6 Dock (key).** Open the skills app and the contact app, click **Copy address**, then **Copy number**.
  **Expect:** your skills in groups, then your email, WhatsApp number and links. The pill says "Email copied", then "Number copied".
- [ ] **7.7 Light and dark.** Click the half circle in the dock, then the one in the navigation bar.
  **Expect:** the first changes only the phone, and the pill says which mode is on. The second changes the whole site, and the phone takes the same mode. After a reload the site's mode is remembered, and the phone follows it.
- [ ] **7.8 With a focus.** Open `/?focus=ios`, then `/?focus=software`. Restart the server first if you did 2.9.
  **Expect:** the icons are in a different order.
- [ ] **7.9 App icon (key).** Upload a square image in the Media library. Choose it in Sample On-Device ML Project > App showcase > **App icon**, save and publish.
  **Expect:** the phone shows the image instead of "SO".
- [ ] **7.10 Keyboard only.** Press Tab until an icon is outlined, press Enter, then Escape.
  **Expect:** the app opens and closes, and the same icon is outlined again.
- [ ] **7.11 Other hero choices.** Appearance > **Hero visual**: try **Technical illustration**, then **None**, and publish each time.
  **Expect:** the illustration, then no graphic. Set it back to **Interactive phone**.
- [ ] **7.12 Indonesian.** Open `/id`.
  **Expect:** the pill and the buttons inside the phone are in Indonesian.

## 8. Gallery, accessibility and uploads

- [ ] **8.1 App Preview.** Open an app project. Swipe or drag the screenshots, use the arrow keys, and open one full screen. Click it to zoom in steps, use the slider, then **Fit**.
  **Expect:** iPhone screenshots show three or four at once on a laptop; otherwise one clear screenshot with its neighbours dimmed. Nothing gets selected while dragging.
- [ ] **8.2 Contrast.** Choose the accessibility button in the top bar, then **Increased**. Reload.
  **Expect:** stronger text and borders, remembered after the reload, in dark and light.
- [ ] **8.3 Read aloud (key).** Choose **Read This Page**, then pause, skip and stop.
  **Expect:** you hear the page in order and the part being read is marked.
- [ ] **8.4 Upload where you need it.** In the admin, use **Upload** on a thumbnail or a screenshot list.
  **Expect:** the image is added there and also appears in the Media library.
- [ ] **8.5 Certifications.** Add one with a picture and publish.
  **Expect:** you must confirm you checked the picture, and it shows on About.
- [ ] **8.6 Keyboard only.** Put the mouse away and go through a page with Tab, Enter and Escape.
  **Expect:** you can always see where you are and reach everything.

## 9. Automatic tests

Stop the sample site, close its terminal and open a new one. Run these one at a time.

- [ ] **9.1** Types and code style. **Expect:** no errors.

  ```powershell
  npm run typecheck
  ```

  ```powershell
  npm run lint
  ```

- [ ] **9.2** Unit tests. **Expect:** 283 passed.

  ```powershell
  npm test
  ```

- [ ] **9.3** Publishing tests. These need Java. **Expect:** 20 passed.

  ```powershell
  npm run test:firestore
  ```

- [ ] **9.4** Browser tests. **Expect:** 50 passed.

  ```powershell
  npm run test:e2e
  ```

- [ ] **9.5** GitHub. After you push, open your repository > **Actions**. **Expect:** both jobs are green.

---

# Part B: on the live site

Do these after you deploy. They use your real content, so check the preview before you publish.

## B1. First check after deploying

- [ ] **B1.1 Old content still works (key).** Open every page, in English and Indonesian.
  **Expect:** everything looks as before, with the new motion.
- [ ] **B1.2 Language switch.** Open one of your project pages directly and click **ID**.
  **Expect:** no 404.
- [ ] **B1.3 Privacy notice.** Settings > **Insert suggested text**, save and publish. Open **Privacy** in the footer.
  **Expect:** the new text. Do this before B2.

## B2. Application link counts

- [ ] **B2.1 A visit is counted (key).**
  1. Create a link with the name "My own test" and copy it.
  2. Open it in a private window, then open one project.
  3. Reload **Application links** in the admin.

  **Expect:** 1 visit, today's date (in UTC) and that project. If nothing is counted, check that **Settings > Count page views** is on and published, and that your browser does not send Do Not Track or Global Privacy Control.
- [ ] **B2.2 Made-up code.** Open `/?ref=made-up-code`.
  **Expect:** the normal site. No new link appears in the admin.
- [ ] **B2.3 No cookies.** On the public site in a new private window, press F12 > Application > Cookies.
  **Expect:** empty.
- [ ] **B2.4 Clean up.** Delete the test link.

## B3. Your apps

- [ ] **B3.1 Screenshots.** Add real screenshots to one app, check the preview, then publish.
  **Expect:** sharp and in the shape of a real device, on the project page and in the phone.
- [ ] **B3.2 Demo video (key).** Add a screen recording and play it in Chrome and on an iPhone.
  **Expect:** it plays in both.
- [ ] **B3.3 Store buttons.** Click both store buttons.
  **Expect:** the App Store and TestFlight pages of your own apps.
- [ ] **B3.4 Smart App Banner (key).** On an iPhone, open the project page of your App Store app directly in Safari.
  **Expect:** Apple's banner at the top. TestFlight apps have none.

## B4. On a real phone

- [ ] **B4.1 Interactive phone (key).** In Safari on an iPhone, open and close apps by tapping, and swipe the bar up.
  **Expect:** smooth, and the page still scrolls normally when you swipe over the phone.
- [ ] **B4.2 Copy email.** Use **Copy address** in the phone, then paste in Notes.
  **Expect:** your email address.
- [ ] **B4.3 Card to page.** Open a project from its card.
  **Expect:** the image grows, or the page simply opens on older versions. It must never get stuck.
- [ ] **B4.4 Reduce Motion.** On the iPhone, switch on Settings > Accessibility > Motion > **Reduce Motion** and reload.
  **Expect:** apps in the phone open without springing.

## B5. Live API (optional)

- [ ] **B5.1** Follow "Turn it on" and "Request" in [api.md](api.md).
  **Expect:** your real published content with the key, and an error without it.

---

# Results

Tested on: ____________  Browser and device: ____________

| Test | What happened | Fixed? |
|---|---|---|
| | | |
| | | |
| | | |
