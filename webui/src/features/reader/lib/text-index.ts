/**
 * The text of every page of a stored PDF, read once and saved beside it as
 * reader/text/<id>.json. Server-only. The PDF itself is never changed.
 */
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { readJsonFileStrict, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import { pageText } from "./page-content";
import { pdfFile, ReaderError, textFile } from "./store";

type Progress = (done: number, total: number) => void;

const building = new Map<string, Promise<string[]>>();

async function build(root: string, id: string, onProgress: Progress): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const data = new Uint8Array(await fs.readFile(pdfFile(root, id)));
  const assets = path.join(/*turbopackIgnore: true*/ process.cwd(), "node_modules", "pdfjs-dist");
  const task = pdfjs.getDocument({ data, cMapUrl: `${assets}/cmaps/`, cMapPacked: true, verbosity: 0 });
  try {
    const pdf = await task.promise;
    const pages: string[] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      try {
        pages.push(await pageText(pdf, number));
      } catch {
        pages.push(""); // One damaged page must not lose the rest.
      }
      (await pdf.getPage(number)).cleanup();
      if (number % 25 === 0) {
        onProgress(number, pdf.numPages);
        await new Promise((done) => setImmediate(done)); // Let other requests run.
      }
    }
    await writeJsonAtomic(textFile(root, id), { pages });
    return pages;
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException") {
      throw new ReaderError("Chapter and whole-book questions do not work on password-protected PDFs. Use “This page”.");
    }
    throw error;
  } finally {
    await task.destroy();
  }
}

export async function pageTexts(root: string, id: string, onProgress: Progress): Promise<string[]> {
  const saved = await readJsonFileStrict<{ pages: string[] } | null>(textFile(root, id), null);
  if (saved) return saved.pages;
  const key = textFile(root, id);
  let running = building.get(key);
  if (!running) {
    running = build(root, id, onProgress).finally(() => building.delete(key));
    building.set(key, running);
  }
  return running;
}
