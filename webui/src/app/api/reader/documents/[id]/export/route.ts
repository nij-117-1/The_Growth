/**
 * GET ?mode=annotated|flat: one of the signed-in user's PDFs with their marks in it.
 * Built on the server, so the browser does not have to download the original first.
 */
import { promises as fs } from "node:fs";
import { NextResponse, type NextRequest } from "next/server";
import { EncryptedPDFError } from "@cantoo/pdf-lib";
import { exportPdf } from "@/features/reader/lib/export";
import { currentReader, getDocument, pdfFile } from "@/features/reader/lib/store";

export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const mode = request.nextUrl.searchParams.get("mode");
  if (mode !== "annotated" && mode !== "flat") return fail("Unknown download type.", 400);
  const found = await getDocument((await params).id);
  if (!found) return fail("Not found", 404);

  try {
    const { root } = await currentReader();
    const bytes = await exportPdf(await fs.readFile(pdfFile(root, found.doc.id)), found.marks, mode);
    const name = `${found.doc.title} (${mode === "flat" ? "flattened" : "annotated"}).pdf`;
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(name)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof EncryptedPDFError) {
      return fail("This PDF is password-protected, so marks cannot be added to a copy. Download the original instead.", 422);
    }
    console.error("[reader] export failed", error);
    return fail("Could not build that PDF. Download the original instead.", 500);
  }
}
