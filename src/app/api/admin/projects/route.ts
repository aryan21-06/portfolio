import { NextResponse } from "next/server";
import { withAdminAuth } from "@/src/lib/auth/api";
import { getAllProjects } from "@/src/lib/data";
import { upsertProject } from "@/src/lib/mutations";

export async function GET(request: Request) {
  return withAdminAuth(request, async () => {
    const items = await getAllProjects();
    return NextResponse.json({ items });
  });
}

export async function POST(request: Request) {
  return withAdminAuth(request, async () => {
    const body = await request.json();
    const id = await upsertProject(null, body);
    return NextResponse.json({ id }, { status: 201 });
  });
}
