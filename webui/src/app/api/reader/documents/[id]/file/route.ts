/**
 * Serves one of the signed-in user's PDFs, with byte ranges so the reader can
 * show a large file before it has all arrived.
 */
import { createReadStream, promises as fs } from "node:fs";
import { Readable } from "node:stream";
import { NextResponse, type NextRequest } from "next/server";
import { currentReader, pdfFile } from "@/features/reader/lib/store";
import { DocIdSchema } from "@/features/reader/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = DocIdSchema.safeParse((await params).id);
  const { root } = await currentReader();
  const file = id.success ? pdfFile(root, id.data) : null;
  const size = file ? await fs.stat(file).then((s) => s.size, () => null) : null;
  if (!file || size === null) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let start = 0;
  let end = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  const partial = Boolean(range && (range[1] || range[2]));
  if (range && partial) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else {
      start = Math.max(0, size - Number(range[2]));
    }
    if (start > end) {
      return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
  }

  const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream<Uint8Array>;
  return new NextResponse(stream, {
    status: partial ? 206 : 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-cache",
      "X-Content-Type-Options": "nosniff",
      ...(partial ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
    },
  });
}
