import "server-only";
import { revalidatePath } from "next/cache";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminDb } from "@/src/lib/firebase/admin";
import {
  aboutSchema,
  blogSchema,
  estimateReadingTime,
  experienceSchema,
  projectSchema,
  skillSchema,
} from "@/src/lib/schemas";

export function revalidatePortfolio(paths: string[] = []) {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/resume");

  for (const path of paths) {
    if (path.includes("[")) {
      revalidatePath(path, "page");
    } else {
      revalidatePath(path);
    }
  }
}

async function assertUniqueSlug(
  collection: "skills" | "experience" | "projects" | "blogs",
  slug: string,
  ignoreId: string | null
) {
  const existing = await getAdminDb()
    .collection(collection)
    .where("slug", "==", slug)
    .limit(2)
    .get();

  const conflict = existing.docs.find((doc) => doc.id !== ignoreId);
  if (conflict) {
    throw new Error(`Slug "${slug}" is already used by another ${collection.slice(0, -1)} entry.`);
  }
}

export async function updateAbout(rawInput: unknown) {
  const data = aboutSchema.parse(rawInput);

  await getAdminDb()
    .doc("site/about")
    .set(
      {
        ...data,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

  revalidatePortfolio(["/about"]);
  return data;
}

export async function upsertSkill(id: string | null, rawInput: unknown) {
  const data = skillSchema.parse(rawInput);
  await assertUniqueSlug("skills", data.slug, id);

  const collection = getAdminDb().collection("skills");
  const docId = id ?? data.slug;
  const docRef = collection.doc(docId);

  if (!id) {
    const existing = await docRef.get();
    const targetRef = existing.exists ? collection.doc() : docRef;
    await targetRef.set({
      ...data,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    revalidatePortfolio(["/skills"]);
    return targetRef.id;
  }

  await docRef.set(
    {
      ...data,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  revalidatePortfolio(["/skills"]);
  return docId;
}

export async function deleteSkill(id: string) {
  await getAdminDb().collection("skills").doc(id).delete();
  revalidatePortfolio(["/skills"]);
}

export async function upsertExperience(id: string | null, rawInput: unknown) {
  const data = experienceSchema.parse(rawInput);
  await assertUniqueSlug("experience", data.slug, id);

  const collection = getAdminDb().collection("experience");
  const docId = id ?? data.slug;
  const docRef = collection.doc(docId);

  if (!id) {
    const existing = await docRef.get();
    const targetRef = existing.exists ? collection.doc() : docRef;
    await targetRef.set({
      ...data,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    revalidatePortfolio(["/experience"]);
    return targetRef.id;
  }

  await docRef.set(
    {
      ...data,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  revalidatePortfolio(["/experience"]);
  return docId;
}

export async function deleteExperience(id: string) {
  await getAdminDb().collection("experience").doc(id).delete();
  revalidatePortfolio(["/experience"]);
}

export async function upsertProject(id: string | null, rawInput: unknown) {
  const data = projectSchema.parse(rawInput);
  await assertUniqueSlug("projects", data.slug, id);

  const collection = getAdminDb().collection("projects");
  const docId = id ?? data.slug;
  const docRef = collection.doc(docId);

  let previousSlug: string | null = null;
  if (id) {
    const snap = await docRef.get();
    previousSlug = (snap.data()?.slug as string | undefined) ?? null;
  }

  if (!id) {
    const existing = await docRef.get();
    const targetRef = existing.exists ? collection.doc() : docRef;
    await targetRef.set({
      ...data,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    revalidatePortfolio(["/projects", `/projects/${data.slug}`, "/(public)/projects/[slug]"]);
    return targetRef.id;
  }

  await docRef.set(
    {
      ...data,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  const paths = ["/projects", `/projects/${data.slug}`, "/(public)/projects/[slug]"];
  if (previousSlug && previousSlug !== data.slug) {
    paths.push(`/projects/${previousSlug}`);
  }
  revalidatePortfolio(paths);
  return docId;
}

export async function deleteProject(id: string) {
  const docRef = getAdminDb().collection("projects").doc(id);
  const snap = await docRef.get();
  const slug = snap.data()?.slug as string | undefined;
  await docRef.delete();

  const paths = ["/projects", "/(public)/projects/[slug]"];
  if (slug) paths.push(`/projects/${slug}`);
  revalidatePortfolio(paths);
}

export async function upsertBlog(id: string | null, rawInput: unknown) {
  const data = blogSchema.parse(rawInput);
  await assertUniqueSlug("blogs", data.slug, id);

  const collection = getAdminDb().collection("blogs");
  const docId = id ?? data.slug;
  const docRef = collection.doc(docId);

  const existingSnap = id ? await docRef.get() : null;
  const previousSlug = (existingSnap?.data()?.slug as string | undefined) ?? null;
  const existingPublishedAt = existingSnap?.data()?.publishedAt;

  let publishedAtValue: unknown = existingPublishedAt ?? null;
  if (data.publishedAt) {
    const parsed = new Date(data.publishedAt);
    publishedAtValue = Number.isNaN(parsed.getTime())
      ? FieldValue.serverTimestamp()
      : Timestamp.fromDate(parsed);
  } else if (data.status === "published" && !existingPublishedAt) {
    publishedAtValue = FieldValue.serverTimestamp();
  }

  const readingTimeMinutes = data.readingTimeMinutes ?? estimateReadingTime(data.content);
  const seo = {
    title: data.seo?.title || data.title,
    description: data.seo?.description || data.excerpt,
  };

  const payload = {
    slug: data.slug,
    title: data.title,
    excerpt: data.excerpt,
    content: data.content,
    tags: data.tags,
    isTech: data.isTech,
    readingTimeMinutes,
    coverImageUrl: data.coverImageUrl,
    publishedAt: publishedAtValue,
    status: data.status,
    order: data.order,
    seo,
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (!id) {
    const collisionSnap = await docRef.get();
    const targetRef = collisionSnap.exists ? collection.doc() : docRef;
    await targetRef.set({
      ...payload,
      createdAt: FieldValue.serverTimestamp(),
    });
    revalidatePortfolio(["/blogs", `/blogs/${data.slug}`, "/(public)/blogs/[slug]"]);
    return targetRef.id;
  }

  await docRef.set(payload, { merge: true });

  const paths = ["/blogs", `/blogs/${data.slug}`, "/(public)/blogs/[slug]"];
  if (previousSlug && previousSlug !== data.slug) {
    paths.push(`/blogs/${previousSlug}`);
  }
  revalidatePortfolio(paths);
  return docId;
}

export async function deleteBlog(id: string) {
  const docRef = getAdminDb().collection("blogs").doc(id);
  const snap = await docRef.get();
  const slug = snap.data()?.slug as string | undefined;
  await docRef.delete();

  const paths = ["/blogs", "/(public)/blogs/[slug]"];
  if (slug) paths.push(`/blogs/${slug}`);
  revalidatePortfolio(paths);
}
