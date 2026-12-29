# Private JSON API

One read-only address returns everything visitors can see on your site as JSON, for example for an iOS app. It only answers requests with your secret key.

## Turn it on

1. Create a key. Run this and copy the result:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

2. Put it in `.env.local` as `CONTENT_API_KEY=...`, and in Vercel as a **Secret** for Production. Use a different key for each.
3. Redeploy.

Without a key of at least 32 characters the API is off and answers 404. To replace a key, change the value and redeploy. The old one stops working immediately.

## Request

```
GET https://your-site.vercel.app/api/v1/content?locale=en
Authorization: Bearer YOUR_KEY
```

`locale` is `en` (default) or `id`. Texts without an Indonesian version come back in English, as on the site.

Try it in PowerShell. It asks for the key, so the key does not end up in your command history:

```powershell
$key = Read-Host "API key"
Invoke-RestMethod "https://your-site.vercel.app/api/v1/content" -Headers @{ Authorization = "Bearer $key" } | ConvertTo-Json -Depth 12
```

| Status | Meaning |
|---|---|
| 200 | The content |
| 304 | Nothing changed since the `ETag` you sent in `If-None-Match` |
| 400 | `locale` is not `en` or `id` |
| 401 | The key is missing or wrong |
| 404 | The API is off: `CONTENT_API_KEY` is missing or too short |
| 503 | Nothing is published yet |

## Response

| Field | Contents |
|---|---|
| `version`, `publishedAt`, `locale` | Which published version this is |
| `profile` | `name`, `title`, `subtitle`, `intro`, `bio`, `status`, `availability`, `portrait`, `email`, `phone`, `location`, `social[]` |
| `resume` | The CV: `fileName`, `url`, `sizeBytes`, or null. The field keeps its old name so existing apps keep working |
| `focuses[]` | `id`, `name` |
| `projects[]` | `id`, `slug`, `url`, `title`, `summary`, `role`, `type`, `category`, `year`, `featured`, `technologies[]`, `focuses[]`, `thumbnail`, `links[]`, `highlights[]` with `value`, `label`, `outcomes[]`, `app`, `sections[]` |
| `projects[].app` | `device` (`iphone`, `ipad` or `website`), `icon`, `appStoreUrl`, `testFlightUrl`, `screenshots[]`, `demoVideo` |
| `experience[]` | `id`, `organization`, `role`, `employmentType`, `location`, `startDate`, `endDate`, `current`, `highlights[]`, `technologies[]` |
| `education[]` | `id`, `institution`, `degree`, `field`, `startDate`, `endDate`, `current`, `description`, `achievements[]` |
| `certifications[]` | `id`, `kind` (`certification` or `award`), `title`, `issuer`, `date`, `url`, `image` |
| `skills[]` | `id`, `name`, `description`, `skills[]` with `id`, `name`, `level`, `focuses[]` |

- Lists are in the order you set in the admin.
- Every field is always present. Optional values are null, and other empty texts are `""`.
- Months are `YYYY-MM`. `publishedAt` is an ISO 8601 time with milliseconds.
- Images have `url`, `width`, `height`, `alt`. Videos also have `posterUrl` and `durationSeconds`, and are MP4.

`sections[]` have `id`, `kind`, `title` and `blocks[]`. The `type` of a block decides its other fields:

| `type` | Fields |
|---|---|
| `text` | `markdown` |
| `code` | `language`, `code`, `caption` |
| `metrics` | `items[]` with `value`, `label` |
| `links` | `items[]` with `label`, `url` |
| `images` | `images[]`, `caption` |
| `video` | `video`, `caption` |

Skip a block type you do not know, so an older app keeps working when a new one is added.

## What is never returned

Drafts, hidden projects and sections, older versions, version notes, application links, analytics, the media library and site settings. Your email and phone are included when they are on your public contact page.

## Using it from Swift

```swift
struct Portfolio: Decodable {
    struct Project: Decodable, Identifiable {
        let id: String
        let title: String
        let summary: String
        let year: Int?
    }
    let version: Int
    let projects: [Project]
}

func loadPortfolio(key: String) async throws -> Portfolio {
    var request = URLRequest(url: URL(string: "https://your-site.vercel.app/api/v1/content")!)
    request.setValue("Bearer \(key)", forHTTPHeaderField: "Authorization")
    let (data, response) = try await URLSession.shared.data(for: request)
    guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
    return try JSONDecoder().decode(Portfolio.self, from: data)
}
```

`URLSession` sends `If-None-Match` by itself and hands you the saved copy after a 304.

**A key inside an app can be extracted by anyone who has the app.** That is fine on your own phone. Before you put such an app on the App Store or TestFlight, assume the key is public: it opens nothing that your website does not already show, but do not reuse it anywhere else. Never commit it to Git.
