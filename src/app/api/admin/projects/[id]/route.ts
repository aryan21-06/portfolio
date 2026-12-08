import { NextResponse } from "next/server";
import { isValidDocId, withAdminAuth } from "@/src/lib/auth/api";
import { deleteProject, upsertProject } from "@/src/lib/mutations";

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
    await upsertProject(id, body);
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
    await deleteProject(id);
    return NextResponse.json({ ok: true });
  });
}
