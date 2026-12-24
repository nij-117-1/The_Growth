/**
 * POST /api/reader/documents with the PDF as the raw body and the title in
 * x-doc-title (URI encoded). Streamed to disk, so large files are not held in memory.
 */
import { NextResponse, type NextRequest } from "next/server";
import { addDocument, ReaderError } from "@/features/reader/lib/store";
import { TitleSchema } from "@/features/reader/types";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  // The custom content type forces a CORS preflight, so other sites cannot post here.
  if (request.headers.get("content-type") !== "application/pdf" || !request.body) {
    return NextResponse.json({ error: "Send a PDF file." }, { status: 415 });
  }
  let title = "";
  try {
    title = decodeURIComponent(request.headers.get("x-doc-title") ?? "").trim().slice(0, 200);
  } catch {
    // A badly encoded name falls back to the default below.
  }
  try {
    const doc = await addDocument(TitleSchema.catch("Untitled").parse(title), request.body);
    return NextResponse.json({ id: doc.id }, { status: 201 });
  } catch (error) {
    if (error instanceof ReaderError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("[reader] upload failed", error);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
