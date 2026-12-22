# Test cases before you commit

This covers only the latest changes: the App Preview gallery, the project page, highlights and outcomes, certifications, accessibility and screen readers, and uploading where you need an image. The older features are in [test-cases.md](test-cases.md).

Tick a box when the result matches **Expect**. If it does not, write the number and what happened in the table at the end. Short on time? Do the tests marked **(key)**.

## Start the sample site

Run this in the project folder, then open http://localhost:3000. The admin is at http://localhost:3000/admin and needs no sign-in.

```powershell
$env:CLOUDINARY_CLOUD_NAME=" "; $env:CONTENT_SOURCE="mock"; npm run dev
```

- The admin must show a **Prototype** badge. If it does not, stop: you are on your real content.
- Everything resets when you stop the server with Ctrl+C.
- "Publish" means **Publish** in the top bar, then **Publish now**.
- Have two or three small pictures ready (PNG or JPEG, under 3 MB), one picture over 3 MB and one text file.

---

## 1. App Preview gallery

Open http://localhost:3000/projects/sample-ios-app.

- [ ] **1.1 Several at once (key).** On a laptop, with the window maximised, scroll to **App Preview**.
  **Expect:** three or four clear phone screenshots side by side, the next one peeking, arrows but no dots, and a counter such as `1–4 / 5`.
- [ ] **1.2 One in focus (key).** Make the window narrower than about 1000 pixels.
  **Expect:** one clear screenshot, its neighbour dimmed and blurred, dots, and a `1 / 5` counter.
- [ ] **1.3 Mouse drag (key).** Drag the screenshots left, then right, at both widths.
  **Expect:** they slide and settle. Nothing turns blue or gets picked up as a picture, and nothing opens when you let go.
- [ ] **1.4 Buttons, dots and neighbour.** Use the arrows. In the narrow window also click a dot, then a dimmed screenshot.
  **Expect:** wide, the arrows move on by a screenful; narrow, each moves to that screenshot. The counter follows, and an arrow is off at its end.
- [ ] **1.5 Keyboard.** Press Tab until a screenshot has an outline, then press the arrow keys, Home and End.
  **Expect:** the gallery moves on, to the start and to the end.
- [ ] **1.5b Full screen (key).** Click a screenshot (in the narrow window, the one in focus). Use the arrow keys, then press Escape.
  **Expect:** a large view that steps through the screenshots, then closes, with the outline back on the screenshot you were viewing.
- [ ] **1.6 Heading.** Look at the section title.
  **Expect:** "App Preview", with a capital P.

## 2. Project page

- [ ] **2.1 Tidy details (key).** Look above App Preview on the same page.
  **Expect:** no box around them. Under a thin line: Category, Role and Year in one row, then Technologies, then Links if there are any, all starting at the same left edge.
- [ ] **2.1b Website frame.** Admin > a project without screenshots > **App showcase** > **Show as** > **Website**. Upload a wide screenshot, save and preview.
  **Expect:** **Website Preview** with a browser window around the screenshot. A very tall screenshot shows its top, and all of it when enlarged.
- [ ] **2.2 One store button.** Look for the App Store button.
  **Expect:** it appears once, not repeated under Links.
- [ ] **2.3 Next project.** Scroll to the bottom and click **Next Project**.
  **Expect:** Sample On-Device ML Project opens, with no empty "Highlights and Outcomes" heading.
- [ ] **2.4 Back to top.** Scroll well down a long page and click the round arrow at the bottom right.
  **Expect:** you return to the top, and the arrow disappears.
- [ ] **2.5 View Details.** On the home page, tap an app in the phone. If there is no phone, choose Appearance > **Hero visual** > **Interactive phone** and publish.
  **Expect:** the button says **View Details** and opens the project.

## 3. Highlights and outcomes

- [ ] **3.1 Shown on the page.** Open the Sample iOS App page.
  **Expect:** **Highlights and Outcomes** with two tiles and two ticked lines.
- [ ] **3.2 Add your own (key).**
  1. Admin > Projects > Sample iOS App > **Details** > **Highlights and outcomes**.
  2. **Add highlight**: enter a Figure and "What it means". Add a new line under **Outcomes**.
  3. **Save draft**, then **Preview**.

  **Expect:** both appear in the preview. The public page changes only after you publish.
- [ ] **3.3 Indonesian.** Open `/id/projects/sample-ios-app`.
  **Expect:** the section headings are in Indonesian. Text you gave no Indonesian version shows in English.
- [ ] **3.4 Empty hides it.** Remove every highlight and outcome, save and publish.
  **Expect:** the whole section is gone from the public page.

## 4. Certifications and awards

- [ ] **4.1 Public section.** Open `/about`.
  **Expect:** **Certifications & Awards** with a certificate and an award. **Verify Credential** opens in a new tab, and the certificate picture enlarges and closes.
- [ ] **4.2 Required fields.** Admin > Certifications > **Add certification or award**, then **Save to draft** with everything empty.
  **Expect:** messages for the title, issuer and date, and nothing is added.
- [ ] **4.3 Privacy check (key).** Fill in the fields, upload a picture, and save without switching on **I checked this image and it is safe to make public**.
  **Expect:** a warning list of things to cover, and the save is refused until you switch it on.
- [ ] **4.4 A new picture is checked again.** With the switch on, change the picture.
  **Expect:** the switch turns off.
- [ ] **4.5 Publish (key).** Save, then publish.
  **Expect:** the entry appears on `/about`.
- [ ] **4.6 Home page choice.** Edit it, switch off **Show on homepage**, save and publish.
  **Expect:** gone from the home page, still on `/about`.
- [ ] **4.7 Bad link.** Enter `http://example.com` as the **Verification link** and save.
  **Expect:** refused, because it must start with `https://`.

## 5. Accessibility

The button with a person symbol in the top bar.

- [ ] **5.1 Increased contrast (key).** Choose **Increased**, then reload.
  **Expect:** stronger text and borders, no see-through surfaces, and still on after the reload.
- [ ] **5.2 Both modes.** Switch between light and dark with contrast increased. Visit Home, About, a project and Contact.
  **Expect:** everything stays readable. Choose **Standard** to go back.
- [ ] **5.3 Device setting.** In a new Incognito window in Chrome, press F12, then Ctrl+Shift+P, choose **Show Rendering**, set **Emulate CSS media feature prefers-contrast** to **more**, and open the site.
  **Expect:** the site starts in increased contrast.
- [ ] **5.4 Read aloud (key).** With sound on, open a project and choose **Read This Page**.
  **Expect:** you hear the page from the top, and the part being read is marked. Links are announced as "Link" and buttons as "Button", for example "Link: Back to Projects". Controls that show only an icon are not read.
- [ ] **5.5 Player.** Use pause, resume, next sentence, previous sentence, the speed button and stop.
  **Expect:** each does what it says. Stop removes the player and the mark.
- [ ] **5.6 Leaving stops it.** Start reading, then open another page.
  **Expect:** the voice stops at once.
- [ ] **5.7 Keyboard only.** Without the mouse, open the menu with Tab and Enter, change the contrast, then press Escape.
  **Expect:** you can always see where you are, and Escape closes the menu.
- [ ] **5.8 Less motion.** In Windows, go to Settings > Accessibility > Visual effects, switch off **Animation effects** and reload `/about`.
  **Expect:** the gallery and pages move without animation, and the language level bars are filled, not empty. Switch the setting back afterwards.

## 6. Uploading where you need it

- [ ] **6.1 Single image (key).** Admin > Projects > a project > **Details** > Thumbnail > **Upload**. Choose a picture.
  **Expect:** it appears as the thumbnail straight away.
- [ ] **6.2 It joins the library (key).** Open **Media library**.
  **Expect:** the picture from 6.1 is listed.
- [ ] **6.3 Drag and drop.** Drag a picture from File Explorer onto a picker.
  **Expect:** a dashed outline while over it, then the picture is used.
- [ ] **6.4 Several screenshots.** **App showcase** tab > Screenshots > **Upload**, and choose two or three.
  **Expect:** all are added to the list.
- [ ] **6.5 Describe.** Click **Describe** on a new screenshot, type a description and choose **Use this description**.
  **Expect:** the text shows in that row, and in the Media library.
- [ ] **6.6 Save keeps it.** **Save draft**, reload the page.
  **Expect:** the thumbnail and screenshots are still there.
- [ ] **6.7 Every picker.** Check for **Upload** on: Profile portrait, app icon, case study image and gallery, SEO sharing image and certificate picture.
  **Expect:** it is there and works.
- [ ] **6.8 Wrong files (key).** Upload the text file (drag it on), then the picture over 3 MB.
  **Expect:** a clear message each time, and nothing is added.
- [ ] **6.9 Media library still works.** Upload from the Media library page itself.
  **Expect:** a progress bar, then the picture in the list.

## 7. Small screen

- [ ] **7.1** Press F12, then Ctrl+Shift+M, set the width to 375. Look at Home, About, a project and the accessibility menu.
  **Expect:** nothing is cut off, the page does not scroll sideways, and the gallery swipes by touch.

## 7b. Screen readers and keyboard

For 7b.1 to 7b.4, use only the keyboard. For 7b.5, turn on Narrator in Windows with Ctrl+Windows+Enter (the same keys turn it off).

- [ ] **7b.1 Skills tabs.** On the home page, Tab to the skill groups, then press the arrow keys, Home and End.
  **Expect:** the group changes, and one more Tab leaves the tab row.
- [ ] **7b.2 After moving page (key).** Tab to a project, press Enter, then press Tab once.
  **Expect:** you carry on from the top of the new page's content, not from the top bar.
- [ ] **7b.3 Phone menu.** Make the window narrow, open the menu with Enter, then press Escape.
  **Expect:** the menu closes and the menu button has the outline.
- [ ] **7b.4 Read aloud focus.** Choose **Read This Page**, then **Stop**.
  **Expect:** the outline is never lost.
- [ ] **7b.5 Listen (key).** With Narrator on, move through Home and a project with the arrow keys.
  **Expect:** one top heading per page; no "slash slash" or "bullet"; screenshots are "Enlarge Item 1 of 5"; links that leave the site say "opens in a new tab"; filtering projects says how many are shown.
- [ ] **7b.6 iPhone (optional).** After deploying, turn on Settings > Accessibility > VoiceOver and swipe right through Home and a project.
  **Expect:** the same as 7b.5, and you can open the menu and a screenshot with a double tap.

## 8. Automatic tests

Stop the sample site, close its terminal and open a new one. Run these one at a time.

- [ ] **8.1** Types. **Expect:** no errors.

  ```powershell
  npm run typecheck
  ```

- [ ] **8.2** Code style. **Expect:** no errors.

  ```powershell
  npm run lint
  ```

- [ ] **8.3** Unit tests. **Expect:** 260 passed.

  ```powershell
  npm test
  ```

- [ ] **8.4** Database tests. These need Java. **Expect:** 20 passed. A warning about the Java version is fine.

  ```powershell
  npm run test:firestore
  ```

- [ ] **8.5** Browser tests, including the accessibility checks. **Expect:** 49 passed.

  ```powershell
  npm run test:e2e
  ```

- [ ] **8.6** Production build. **Expect:** it finishes with no errors.

  ```powershell
  npm run build
  ```

## 9. With your real content and a real phone (optional)

These use your real account. Start the site with a new terminal and plain `npm run dev`, then sign in to the admin. **Do not save or publish anything** except where a step says so.

- [ ] **9.1 Your apps (key).** Open your NIOT and Tale Me! project pages.
  **Expect:** NIOT shows several phones on a laptop, Tale Me! one large iPad, every screenshot can be reached, and the iPad frames are equally thick on all four sides.
- [ ] **9.2 Real upload.** In the admin's **Media library**, upload one picture and one short video, then delete both.
  **Expect:** both upload and delete. This changes only your library, not the live site.
- [ ] **9.3 Video picker.** In a project's **App showcase** tab, use **Upload** under Demo video. Leave the page without saving, then delete the video from the Media library.
  **Expect:** the video appears in the picker.
- [ ] **9.4 Real iPhone.** This needs a preview deployment or your local network. Swipe the gallery and try **Read This Page** in Safari.
  **Expect:** smooth swiping while the page still scrolls up and down, and you hear the page. If you skip this, try it right after deploying.

---

## Before committing

- [ ] Every **(key)** test passed.
- [ ] Run the command below. **Expect:** `.env.local` is not in the list. If `test-results/.last-run.json` is listed, it only records the last browser test run and can be left out of the commit.

  ```powershell
  git status
  ```

## Results

Tested on: ____________  Browser and device: ____________

| Test | What happened | Fixed? |
|---|---|---|
| | | |
| | | |
| | | |
