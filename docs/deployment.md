# Deployment on Vercel

The site runs on Vercel using its generated address. A custom domain is optional and can be added later.

## 1. Put the code on GitHub

```powershell
git add -A
git commit -m "describe the change"
git push
```

`.env.local` is ignored by Git and must never be committed. `.env.example` is committed and has no values.

## 2. Import the project into Vercel

1. In Vercel choose **Add New > Project** and import the GitHub repository.
2. Framework is detected as **Next.js**. Keep the defaults.
3. Add the environment variables (next section) before the first deploy, or redeploy afterwards.

## 3. Environment variables

Open **Settings > Environment Variables**. You can paste the whole contents of `.env.local` into the key box and Vercel splits it into rows.

1. Change `NEXT_PUBLIC_SITE_URL` to your real address, for example `https://your-site.vercel.app`, with no trailing slash.
2. Delete `CONTENT_SOURCE` if it is present. It must never exist on Vercel.
3. Add the variables in two groups:
   - Type **Config**: the four `NEXT_PUBLIC_FIREBASE_*` values, `NEXT_PUBLIC_SITE_URL`, `FIREBASE_PROJECT_ID`, `CLOUDINARY_CLOUD_NAME`.
   - Type **Secret** (Production and Preview only, Vercel does not allow secrets in Development): `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `ADMIN_UID`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `CONTENT_API_KEY` if you use the [JSON API](api.md).
4. Paste `FIREBASE_PRIVATE_KEY` exactly as it is in `.env.local`, with the `\n` sequences.

Variables are read at build time (`NEXT_PUBLIC_*`) and at runtime (the rest). **Redeploy after changing any variable.**

## 4. Node version

`package.json` pins `"node": "24.x"`, which Vercel follows. Keep **Settings > General > Node.js Version** at 24.x as well.

## 5. Deploy

- Every push to the production branch (`master`) deploys to production.
- Every other branch or pull request gets a **preview** deployment with its own address. Previews are blocked from search engines automatically (`robots.txt` disallows everything when `VERCEL_ENV` is `preview`).
- To redeploy without a code change: **Deployments > menu on the latest > Redeploy**.

## 6. First-time checks on the live site

1. Open `https://your-site.vercel.app/admin`. It should redirect to `/admin/login`.
2. Sign in, fill in the Profile and Settings, and publish.
3. Open the public site, `/sitemap.xml` and `/robots.txt`.
4. Add your Vercel address to Firebase **Authentication > Settings > Authorized domains**, and to the API key's website restrictions in Google Cloud.
5. Paste the contents of `firestore.rules` into Firebase **Firestore > Rules** if you have not already.

## 7. Adding a custom domain later

1. Buy the domain from any registrar.
2. In Vercel open **Settings > Domains > Add**, enter the domain and follow the DNS instructions it shows.
3. Change `NEXT_PUBLIC_SITE_URL` to the new address, redeploy, and add the domain to the Firebase authorized domains and API key restrictions.
4. Submit `https://your-domain/sitemap.xml` in Google Search Console (see [seo-guide.md](seo-guide.md)).

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `/admin` shows a plain "Not found" | One of `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` or `ADMIN_UID` is missing in Vercel. Add it and redeploy |
| `/admin/login` is blank and the log shows `ERR_REQUIRE_ESM ... jose` | `firebase-admin` 14 is installed. The project must use `firebase-admin` 13 (already pinned). Check `package.json` and `package-lock.json` were pushed and redeploy |
| Sign-in says "Email or password is incorrect" | Wrong credentials, or no Email/Password user in Firebase Authentication |
| Sign-in says "This account is not authorized" | The user's UID does not match `ADMIN_UID` |
| Uploads say Cloudinary is not configured | The `CLOUDINARY_*` variables are missing in Vercel |
| Resume upload says Cloudinary blocks PDFs | Enable PDF delivery in Cloudinary Settings > Security |
| Canonical links or the sitemap show `localhost` | `NEXT_PUBLIC_SITE_URL` is missing or wrong. Fix it and redeploy |
| Views are not counted | See [analytics-and-privacy.md](analytics-and-privacy.md). Counting only happens in production builds, on the published site, with analytics switched on |

To read errors, open the project in Vercel and use the **Logs** tab. Do not paste keys or secrets when asking for help.
