import { NextResponse } from "next/server";
import { isValidDocId, withAdminAuth } from "@/src/lib/auth/api";
import { deleteBlog, upsertBlog } from "@/src/lib/mutations";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(request, async () => {
    const { id } = await context.params;
    if (!isValidDocId(id)) {
      return NextResponse.json({ error: "Invalid document ID" }, { status: 400 });
    }
    const body = await request.json();
    await upsertBlog(id, body);
    return NextResponse.json({ id });
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(request, async () => {
    const { id } = await context.params;
    if (!isValidDocId(id)) {
      return NextResponse.json({ error: "Invalid document ID" }, { status: 400 });
    }
    await deleteBlog(id);
    return NextResponse.json({ ok: true });
  });
}
