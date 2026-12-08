# Firestore Database Schema

All Firestore documents are serialized on read by `src/lib/data.ts` (converting `Timestamp` values into ISO-8601 strings) and validated on write by `src/lib/schemas.ts`.

## Collections

```text
/site/about
/skills/{skillId}
/experience/{experienceId}
/projects/{projectId}
/blogs/{blogId}
```

### `/site/about`
- `displayName`: `string`
- `handle`: `string`
- `headline`: `string`
- `shortBio`: `string`
- `longBio`: `string`
- `location`: `string`
- `timezone`: `string`
- `availability`: `{ status: string; label: string }`
- `email`: `string`
- `avatarUrl`: `string`
- `socialLinks`: `{ label: string; url: string }[]`
- `interests`: `string[]`
- `currentlyWorkingOn`: `string`
- `resumeUrl`: `string`
- `updatedAt`: `Timestamp` (serialized as `string | null`)

### `/skills/{skillId}`
- `slug`: `string`
- `name`: `string`
- `category`: `string`
- `summary`: `string`
- `tools`: `string[]`
- `featured`: `boolean`
- `status`: `"published" | "draft"`
- `order`: `number`
- `createdAt`, `updatedAt`: `Timestamp`

### `/experience/{experienceId}`
- `slug`: `string`
- `role`: `string`
- `company`: `string`
- `companyUrl`: `string`
- `location`: `string`
- `startDate`: `string` (`YYYY-MM`)
- `endDate`: `string | null` (`YYYY-MM` or `null` for current)
- `summary`: `string`
- `highlights`: `string[]`
- `tags`: `string[]`
- `status`: `"published" | "draft"`
- `order`: `number`
- `createdAt`, `updatedAt`: `Timestamp`

### `/projects/{projectId}`
- `slug`: `string`
- `title`: `string`
- `summary`: `string`
- `content`: `string` (GFM Markdown)
- `role`: `string`
- `tags`: `string[]`
- `links`: `string[]`
- `imageUrl`: `string` (optional uploaded/external URL; falls back to `src/lib/project-media.ts`)
- `featured`: `boolean`
- `status`: `"published" | "draft"`
- `order`: `number`
- `createdAt`, `updatedAt`: `Timestamp`

### `/blogs/{blogId}`
- `slug`: `string`
- `title`: `string`
- `excerpt`: `string`
- `content`: `string` (GFM Markdown)
- `tags`: `string[]`
- `isTech`: `boolean`
- `readingTimeMinutes`: `number`
- `coverImageUrl`: `string`
- `publishedAt`: `Timestamp | null` (auto-set when publishing if missing)
- `status`: `"published" | "draft"`
- `order`: `number`
- `seo`: `{ title: string; description: string }`
- `createdAt`, `updatedAt`: `Timestamp`
