# Setting up Firebase and Cloudinary

This is a one-time setup. You end with a filled-in `.env.local` file.

Never paste keys, the private key or the API secret into chat, screenshots or Git.

## 1. Firebase

### 1.1 Create the project and the web app

1. Open https://console.firebase.google.com and create a project (analytics is not needed).
2. Open **Project settings** (the gear icon) and, under **Your apps**, add a **Web app**. Skip hosting.
3. Copy these four values from the web config into `.env.local`:
   - `apiKey` into `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `authDomain` into `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `projectId` into `NEXT_PUBLIC_FIREBASE_PROJECT_ID` and also into `FIREBASE_PROJECT_ID`
   - `appId` into `NEXT_PUBLIC_FIREBASE_APP_ID`

Do not add Firebase Analytics. This site has its own privacy-friendly counter.

### 1.2 Authentication and the administrator account

1. Open **Authentication > Get started > Sign-in method** and enable **Email/Password**.
2. Open **Authentication > Settings > User actions** and **untick**:
   - **Enable create (sign-up)**, so nobody can register
   - **Enable delete**, so an account cannot be deleted from a browser

   Leave **Email enumeration protection** ticked.
3. Open **Authentication > Users > Add user** and create the one administrator (your email and a long, unique password). This is the only account that can ever use the dashboard.
4. Copy that user's **User UID** into `ADMIN_UID`.

The server compares the signed-in user with `ADMIN_UID` on every request. A different Firebase user, even one created later, is refused.

### 1.3 Firestore

1. Open **Firestore Database > Create database**, choose **production mode** and a region close to your visitors.
2. Open the **Rules** tab, replace everything with the contents of [`firestore.rules`](../firestore.rules) and click **Publish**. These rules deny all direct browser access. The site reads and writes only through its server, which uses the Admin SDK.

### 1.4 Service account for the server

1. Open **Project settings > Service accounts > Generate new private key**. A JSON file downloads.
2. Copy `client_email` into `FIREBASE_CLIENT_EMAIL`.
3. Copy `private_key` into `FIREBASE_PRIVATE_KEY`, keeping the `\n` characters inside the text. In `.env.local` the value looks like `"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"`.
4. Keep the JSON file outside the project folder, or delete it after copying. Never commit it.

### 1.5 Recommended hardening

- In **Google Cloud Console > APIs and Services > Credentials**, open the browser API key and restrict it to **Websites**. Add `localhost`, your Vercel address and later your own domain.
- In **Authentication > Settings > Authorized domains**, add your Vercel address and later your domain.

### 1.6 Why the Admin SDK is pinned to version 13

`firebase-admin` 14 loads a library that Vercel's server rejects (`ERR_REQUIRE_ESM`), which makes the sign-in page crash. Version 13 works everywhere. Do not upgrade it without testing a Vercel deployment.

## 2. Cloudinary

### 2.1 Account and keys

1. Create a free account at https://cloudinary.com.
2. Open **Settings > API Keys**. Copy the three values into `.env.local`:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`

### 2.2 Allow PDF delivery (needed for the resume)

New accounts block PDF delivery. Without this the resume upload is refused with a message.

1. Open **Settings > Security**.
2. Turn on **Allow delivery of PDF and ZIP files**.

### 2.3 What gets stored where

| Kind | Folder | Allowed types | Limit |
|---|---|---|---|
| Images | `portfolio/images` | JPG, PNG, WebP, GIF, AVIF | 10 MB |
| Videos | `portfolio/videos` | MP4, WebM, MOV | 100 MB |
| Resume PDFs | `portfolio/resume` | PDF | 10 MB |

The browser uploads directly to Cloudinary with a signature created by the server. The server then asks Cloudinary what was really stored and records that.

## 3. Check it works

```powershell
npm run dev
```

Open http://localhost:3000/admin/login and sign in. Open **Media** and upload an image. If something is missing, the sign-in page lists the names of the missing variables.
