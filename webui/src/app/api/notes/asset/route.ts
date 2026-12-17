// src/app/api/notes/asset/route.ts
/**
 * Serves an image attached to one of the signed-in user's notes.
 * GET /api/notes/asset?p=assets/<file>. The user comes from the session, and
 * only files under assets/ in that user's notes folder can be read.
 */
import { NextResponse, type NextRequest } from "next/server";
import { currentNotesRoot } from "@/features/notes/lib/notes-root";
import { readImage } from "@/features/notes/lib/assets";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rel = request.nextUrl.searchParams.get("p") ?? "";
  try {
    const root = await currentNotesRoot();
    const { bytes, mime } = await readImage(root, rel);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
