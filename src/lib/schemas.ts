import { z } from "zod";

export const statusSchema = z.enum(["published", "draft"]);

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(120, "Slug must be 120 characters or fewer")
  .regex(slugRegex, "Slug may only contain lowercase letters, numbers, and hyphens");

const optionalString = z.string().trim().default("");

function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .refine(isSafeHttpUrl, "Must be an http:// or https:// URL");

export const optionalHttpUrlSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || isSafeHttpUrl(val), "Must be an http:// or https:// URL")
  .default("");

export const socialLinkSchema = z.object({
  label: z.string().trim().min(1, "Label is required"),
  url: safeHttpUrlSchema,
});

export const aboutSchema = z.object({
  displayName: z.string().trim().min(1, "Display name is required"),
  handle: z.string().trim().min(1, "Handle is required"),
  headline: z.string().trim().min(1, "Headline is required"),
  shortBio: z.string().trim().min(1, "Short bio is required"),
  longBio: z.string().trim().min(1, "Long bio is required"),
  location: optionalString,
  timezone: optionalString,
  availability: z.object({
    status: z.string().trim().default("available"),
    label: z.string().trim().default("Open to opportunities"),
  }),
  email: z.string().trim().email("Valid email is required"),
  avatarUrl: optionalString,
  socialLinks: z.array(socialLinkSchema).default([]),
  interests: z.array(z.string().trim().min(1)).default([]),
  currentlyWorkingOn: optionalString,
  resumeUrl: optionalHttpUrlSchema,
});

export const skillSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1, "Name is required"),
  category: z.string().trim().min(1, "Category is required"),
  summary: optionalString,
  tools: z.array(z.string().trim().min(1)).default([]),
  featured: z.boolean().default(false),
  status: statusSchema.default("published"),
  order: z.coerce.number().int().min(0).default(0),
});

export const experienceSchema = z.object({
  slug: slugSchema,
  role: z.string().trim().min(1, "Role is required"),
  company: z.string().trim().min(1, "Company is required"),
  companyUrl: optionalHttpUrlSchema,
  location: optionalString,
  startDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, "Start date must be YYYY-MM"),
  endDate: z
    .union([
      z.string().trim().regex(/^\d{4}-\d{2}$/, "End date must be YYYY-MM"),
      z.literal(""),
      z.null(),
    ])
    .transform((val) => (val === "" ? null : val)),
  summary: z.string().trim().min(1, "Summary is required"),
  highlights: z.array(z.string().trim().min(1)).default([]),
  tags: z.array(z.string().trim().min(1)).default([]),
  status: statusSchema.default("published"),
  order: z.coerce.number().int().min(0).default(0),
});

export const projectSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1, "Title is required"),
  summary: z.string().trim().min(1, "Summary is required"),
  content: z.string().trim().default(""),
  role: optionalString,
  tags: z.array(z.string().trim().min(1)).default([]),
  links: z.array(safeHttpUrlSchema).default([]),
  imageUrl: optionalString,
  featured: z.boolean().default(false),
  status: statusSchema.default("published"),
  order: z.coerce.number().int().min(0).default(0),
});

export const blogSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1, "Title is required"),
  excerpt: z.string().trim().min(1, "Excerpt is required"),
  content: z.string().trim().min(1, "Content is required"),
  tags: z.array(z.string().trim().min(1)).default([]),
  isTech: z.boolean().default(true),
  readingTimeMinutes: z.coerce.number().int().min(1).optional(),
  coverImageUrl: optionalString,
  publishedAt: z.string().trim().nullable().optional(),
  status: statusSchema.default("draft"),
  order: z.coerce.number().int().min(0).default(0),
  seo: z
    .object({
      title: optionalString,
      description: optionalString,
    })
    .default({ title: "", description: "" }),
});

export type AboutInput = z.infer<typeof aboutSchema>;
export type SkillInput = z.infer<typeof skillSchema>;
export type ExperienceInput = z.infer<typeof experienceSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type BlogInput = z.infer<typeof blogSchema>;

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function estimateReadingTime(markdown: string): number {
  const words = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*`_\-\[\]()!]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return Math.max(1, Math.ceil(words / 200));
}
