import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { verifySameOrigin } from "@/src/lib/auth/csrf";
import { getAdminSession, type AdminSession } from "@/src/lib/auth/session";

const DOC_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidDocId(id: string): boolean {
  return DOC_ID_REGEX.test(id);
}

export async function withAdminAuth(
  request: Request,
  handler: (session: AdminSession) => Promise<Response>
): Promise<Response> {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked" },
      { status: 403 }
    );
  }

  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    return await handler(session);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: error.issues[0]?.message ?? "Validation failed",
          issues: error.issues,
        },
        { status: 400 }
      );
    }
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = message.includes("already used") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
