/**
 * Serves the pdf.js worker and its font and decoder files from node_modules, so
 * they always match the installed version and nothing is fetched from a CDN.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";

const FOLDERS = new Set(["cmaps", "standard_fonts", "wasm", "iccs"]);
const WORKER = "legacy/build/pdf.worker.min.mjs";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  const [folder, name] = parts;
  let relative: string | null = null;
  if (parts.length === 1 && folder === "worker") relative = WORKER;
  else if (parts.length === 2 && FOLDERS.has(folder) && /^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(name)) {
    relative = `${folder}/${name}`;
  }
  if (!relative) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const bytes = await fs.readFile(
      path.join(/*turbopackIgnore: true*/ process.cwd(), "node_modules", "pdfjs-dist", relative),
    );
    const type = /\.m?js$/.test(relative) ? "text/javascript" : relative.endsWith(".wasm") ? "application/wasm" : "application/octet-stream";
    return new NextResponse(new Uint8Array(bytes), {
      headers: { "Content-Type": type, "Cache-Control": "public, max-age=3600" },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
