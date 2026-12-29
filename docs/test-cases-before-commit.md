# Test cases before you commit

This covers only the latest changes: the Emerald card colour, the iPhone, iPad and website previews, captions, zoom, the list heading, project order, WhatsApp and WeChat, and deleting media. The older features are in [test-cases.md](test-cases.md).

Tick a box when the result matches **Expect**. If it does not, write the number and what happened in the table at the end. Short on time? Do the tests marked **(key)**.

## Start the sample site

Run this in the project folder, then open http://localhost:3000. The admin is at http://localhost:3000/admin and needs no sign-in.

```powershell
$env:CLOUDINARY_CLOUD_NAME=" "; $env:CONTENT_SOURCE="mock"; npm run dev
```

- The admin must show a **Prototype** badge. If it does not, stop: you are on your real content.
- Everything resets when you stop the server with Ctrl+C.
- "Publish" means **Publish** in the top bar, then **Publish now**.
- Have ready: three or four wide pictures (like website screenshots), one very tall picture (like a full-page phone screenshot), and one picture in iPad shape. All PNG or JPEG, under 3 MB.

---

## 1. Emerald cards

- [ ] **1.1 Dark (key).** Open the home page and `/about` in dark mode.
  **Expect:** project cards, the skills and languages cards and the contact cards are visibly lighter than the page behind them, without looking grey.
- [ ] **1.2 Light.** Switch to light mode (Appearance > **Color mode** > Light, then publish, or use the switch in the navigation bar if visitors may switch).
  **Expect:** the white cards stand out from a slightly tinted page, and all text is still easy to read.
- [ ] **1.3 Increased contrast.** Accessibility menu > **Increased**, in both modes.
  **Expect:** still readable, with stronger borders. Choose **Standard** afterwards.

## 2. iPhone previews

Open http://localhost:3000/projects/sample-ios-app and scroll to **App Preview**.

- [ ] **2.1 Frames (key).** Look at the phones.
  **Expect:** each frame has the shape of a current iPhone and the screenshot fills it, with no black bars at the top or bottom.
- [ ] **2.2 Caption.** Look under the second screenshot.
  **Expect:** "Plans adjust when the day changes." The others have no caption and no empty space.
- [ ] **2.3 Swipe.** Drag the row sideways. In a window narrower than about 1000 pixels, also click a dot.
  **Expect:** it moves and settles on a screenshot. There are no arrow buttons and no hint text.
- [ ] **2.4 Long screenshot (key).** Admin > Projects > Sample iOS App > **App showcase** > Screenshots > **Upload** the very tall picture. Save and preview.
  **Expect:** the phone shows the top of it and scrolls inside the frame, with a thin scroll indicator that reaches both ends.
- [ ] **2.5 Add a caption.** In the same tab, type a **Caption** for one screenshot, in English and Indonesian. Save and preview, then open the preview at `/id/...`.
  **Expect:** the caption under that screenshot, in the right language.

## 3. iPad previews

- [ ] **3.1 Grid (key).** In Sample iOS App > **App showcase**, set **Show as** to iPad and upload the iPad picture next to the others. Save and preview.
  **Expect:** all screenshots side by side in a grid (two on a narrow window, up to four on a wide one), each in an iPad frame that fits its picture.
- [ ] **3.2 Lift.** Move the mouse over each screenshot.
  **Expect:** it lifts slightly and settles back when the mouse leaves.

## 4. Website previews

- [ ] **4.1 One row (key).** Set **Show as** to Website, replace the screenshots with the wide pictures, save and preview.
  **Expect:** **Website Preview** with every screenshot in one row, each in a browser window.
- [ ] **4.2 Phone width.** Press F12, then Ctrl+Shift+M, and set the width to 375.
  **Expect:** the screenshots are stacked one under another and nothing scrolls sideways.
- [ ] **4.3 Click anywhere.** Click the browser bar of a screenshot, then its corner.
  **Expect:** it opens full screen both times.

## 5. Zoom

Open any preview screenshot full screen.

- [ ] **5.1 Step in (key).** Click the picture several times.
  **Expect:** each click zooms in one step, past the width of the screen. The click after the largest step fits it again.
- [ ] **5.2 Step out.** Zoom in twice, then Shift-click (or Alt-click).
  **Expect:** it zooms out one step.
- [ ] **5.3 Zoom bar (key).** Use minus, plus, drag the slider, then choose **Fit**.
  **Expect:** the zoom changes smoothly, the percentage follows, and **Fit** returns to the whole picture.
- [ ] **5.4 Move around.** Zoom in, then use the mouse wheel and drag the picture.
  **Expect:** the picture moves. Zoomed out, the wheel zooms instead.
- [ ] **5.5 Close.** At **Fit**, click the dark area beside the picture, then open it again and press Escape.
  **Expect:** it closes both times, with the outline back on the screenshot you opened.
- [ ] **5.6 Other screenshots.** With the full screen open, press the left and right arrow keys.
  **Expect:** the next or previous screenshot, fitted again.

## 6. List heading

- [ ] **6.1 Rename (key).** Admin > Projects > Sample On-Device ML Project > **Details** > Presentation > **List heading**: enter "Skills" and "Keahlian". Save and preview, in English and in Indonesian.
  **Expect:** the project page says **Skills** (or **Keahlian**) instead of Technologies.
- [ ] **6.2 Empty.** Clear both boxes, save and preview.
  **Expect:** **Technologies** again.

## 7. Project order

- [ ] **7.1 One list (key).** Open Admin > **Projects**.
  **Expect:** side projects are in the list, marked **Side project**, and there are no up or down arrows.
- [ ] **7.2 Reorder.** Drag a side project between two projects, then publish and open `/projects`.
  **Expect:** the public gallery uses the new order.
- [ ] **7.3 Keyboard.** Focus a drag handle, press Space, an arrow key, then Space again.
  **Expect:** the project moves one place.

## 8. WhatsApp and WeChat

- [ ] **8.1 Contact page (key).** Open `/contact`.
  **Expect:** a WhatsApp entry that opens a WhatsApp chat in a new tab, and a WeChat entry showing `sampledev` with a copy button.
- [ ] **8.2 Copy.** Click the WeChat copy button, then paste somewhere.
  **Expect:** `sampledev`.
- [ ] **8.3 Bad ID.** Admin > Profile > **WeChat ID**: enter `my id!` and save.
  **Expect:** "Letters, numbers, - and _ only", and nothing is saved.
- [ ] **8.4 Empty.** Clear the WeChat ID, save and preview the contact page.
  **Expect:** no WeChat entry.
- [ ] **8.5 Phone app.** On the home page, open the contact app in the phone (Appearance > **Hero visual** > **Interactive phone** if it is not shown).
  **Expect:** the number opens WhatsApp.

## 9. Deleting media

- [ ] **9.1 Used asset (key).** Media library: open a picture used by a project.
  **Expect:** a list of where it is used, and **Delete** is off until you remove it there.
- [ ] **9.2 Unused asset (key).** Upload a picture, open it, click **Delete**, then **Confirm delete**.
  **Expect:** it is gone from the list, and stays gone after a reload.
- [ ] **9.3 Several.** Upload two pictures. Start selecting, pick both (or **Select all unused**) and click **Delete**, then confirm.
  **Expect:** both are removed. Pictures in use cannot be picked, and hovering one says where it is used.

## 10. Automatic tests

Stop the sample site, close its terminal and open a new one. Run these one at a time.

- [ ] **10.1** Types. **Expect:** no errors.

  ```powershell
  npm run typecheck
  ```

- [ ] **10.2** Code style. **Expect:** no errors.

  ```powershell
  npm run lint
  ```

- [ ] **10.3** Unit tests. **Expect:** 283 passed.

  ```powershell
  npm test
  ```

- [ ] **10.4** Database tests. These need Java. **Expect:** 20 passed. A warning about the Java version is fine.

  ```powershell
  npm run test:firestore
  ```

- [ ] **10.5** Browser tests. **Expect:** 50 passed.

  ```powershell
  npm run test:e2e
  ```

- [ ] **10.6** Production build. **Expect:** it finishes with no errors.

  ```powershell
  npm run build
  ```

## 11. With your real content (optional)

Start the site in a new terminal with plain `npm run dev` and sign in. **Do not save or publish anything** except where a step says so.

- [ ] **11.1 Your apps.** Open your iPhone, iPad and website project pages.
  **Expect:** iPhone screenshots in a row, iPad screenshots in a grid, website screenshots in one row, and every one opens and zooms.
- [ ] **11.2 WeChat.** Admin > Profile > **WeChat ID**: enter `nicksonleviel`, save and publish.
  **Expect:** the live contact page shows it.
- [ ] **11.3 SH1NE heading.** Admin > Projects > SH1NE > **List heading**: enter "Skills", save and publish.
  **Expect:** the live SH1NE page says **Skills**.
- [ ] **11.4 Real delete.** Upload a picture in the Media library, then delete it.
  **Expect:** it is gone from the library and from your Cloudinary Media Library.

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
