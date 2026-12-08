import "server-only";
import type { NavIndex } from "@/src/lib/commands";
import { getAdminDb, hasAdminCredentials } from "@/src/lib/firebase/admin";
import type { About, Blog, Experience, Project, Skill } from "@/src/lib/types";

function shouldSkipFirestoreInCi(): boolean {
  return process.env.CI_SKIP_FIRESTORE_PRERENDER === "1" && !hasAdminCredentials();
}

function serializeValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;

  if (
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate: unknown }).toDate === "function"
  ) {
    const date = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map(serializeValue);
  }

  if (typeof value === "object") {
    const record: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      record[key] = serializeValue(entry);
    }
    return record;
  }

  return value;
}

function serializeDoc<T>(id: string, data: Record<string, unknown>): T {
  return {
    id,
    ...(serializeValue(data) as Record<string, unknown>),
  } as T;
}

async function getCollection<T>(collection: string): Promise<T[]> {
  if (shouldSkipFirestoreInCi()) return [];
  const snapshot = await getAdminDb().collection(collection).get();
  return snapshot.docs.map((document) => serializeDoc<T>(document.id, document.data()));
}

function sortByOrder<T extends { order?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

function published<T extends { status: string; order?: number }>(items: T[]): T[] {
  return sortByOrder(items.filter((item) => item.status === "published"));
}

// --------------------
// Public reads
// --------------------

export async function getAbout(): Promise<About | null> {
  if (shouldSkipFirestoreInCi()) return null;
  const document = await getAdminDb().doc("site/about").get();
  if (!document.exists) return null;
  return serializeValue(document.data()) as About;
}

export async function getSkills() {
  return published(await getCollection<Skill>("skills"));
}

export async function getExperience() {
  return published(await getCollection<Experience>("experience"));
}

export async function getProjects() {
  return published(await getCollection<Project>("projects"));
}

export async function getProjectBySlug(slug: string) {
  if (shouldSkipFirestoreInCi()) return null;
  const snapshot = await getAdminDb()
    .collection("projects")
    .where("slug", "==", slug)
    .limit(1)
    .get();
  const document = snapshot.docs[0];

  if (!document || document.data().status !== "published") return null;

  return serializeDoc<Project>(document.id, document.data());
}

export async function getBlogs() {
  const items = published(await getCollection<Blog>("blogs"));
  return items.sort((a, b) => {
    const orderDiff = (a.order ?? 0) - (b.order ?? 0);
    if (orderDiff !== 0) return orderDiff;
    const dateA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const dateB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return dateB - dateA;
  });
}

export async function getBlogBySlug(slug: string) {
  if (shouldSkipFirestoreInCi()) return null;
  const snapshot = await getAdminDb()
    .collection("blogs")
    .where("slug", "==", slug)
    .limit(1)
    .get();
  const document = snapshot.docs[0];

  if (!document || document.data().status !== "published") return null;

  return serializeDoc<Blog>(document.id, document.data());
}

export async function getNavigationIndex(): Promise<NavIndex> {
  try {
    const [projects, blogs] = await Promise.all([getProjects(), getBlogs()]);
    return {
      projects: projects.map((p) => p.slug),
      blogs: blogs.map((b) => b.slug),
    };
  } catch {
    return { projects: [], blogs: [] };
  }
}

// --------------------
// Admin reads (includes drafts)
// --------------------

export async function getAllSkills() {
  return sortByOrder(await getCollection<Skill>("skills"));
}

export async function getAllExperience() {
  return sortByOrder(await getCollection<Experience>("experience"));
}

export async function getAllProjects() {
  return sortByOrder(await getCollection<Project>("projects"));
}

export async function getAllBlogs() {
  const items = await getCollection<Blog>("blogs");
  return items.sort((a, b) => {
    const orderDiff = (a.order ?? 0) - (b.order ?? 0);
    if (orderDiff !== 0) return orderDiff;
    const updatedA = a.updatedAt ? Date.parse(a.updatedAt) : 0;
    const updatedB = b.updatedAt ? Date.parse(b.updatedAt) : 0;
    return updatedB - updatedA;
  });
}
