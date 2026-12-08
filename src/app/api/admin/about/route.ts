import { NextResponse } from "next/server";
import { withAdminAuth } from "@/src/lib/auth/api";
import { getAbout } from "@/src/lib/data";
import { updateAbout } from "@/src/lib/mutations";

export async function GET(request: Request) {
  return withAdminAuth(request, async () => {
    const about = await getAbout();
    return NextResponse.json({ about });
  });
}

export async function PUT(request: Request) {
  return withAdminAuth(request, async () => {
    const body = await request.json();
    const about = await updateAbout(body);
    return NextResponse.json({ about });
  });
}
