import { NextResponse } from "next/server";
import { withAdminAuth } from "@/src/lib/auth/api";
import { getAllBlogs } from "@/src/lib/data";
import { upsertBlog } from "@/src/lib/mutations";

export async function GET(request: Request) {
  return withAdminAuth(request, async () => {
    const items = await getAllBlogs();
    return NextResponse.json({ items });
  });
}

export async function POST(request: Request) {
  return withAdminAuth(request, async () => {
    const body = await request.json();
    const id = await upsertBlog(null, body);
    return NextResponse.json({ id }, { status: 201 });
  });
}
