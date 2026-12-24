/**
 * Per-user storage for Margin. Server-only.
 *
 *   DATA_DIR/user-data/<username>/reader/
 *     index.json         library list and reading position
 *     files/<id>.pdf     the uploaded file, never modified
 *     marks/<id>.json    highlights, notes and pen strokes
 *     text/<id>.json     page text for questions, rebuilt from the PDF if missing
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { createWriteStream, promises as fs } from "node:fs";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeWebStream } from "node:stream/web";
import { dataLocationFromEnv } from "@/lib/data-dir";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readJsonFileStrict, updateJsonFile } from "@/features/user-data/lib/json-file";
import { applyOps } from "./geometry";
import { DocIdSchema, type DocMeta, type Mark, type MarkOp } from "../types";

export const MAX_PDF_BYTES = (Number(process.env.READER_MAX_MB) || 100) * 1024 * 1024;
const MAX_MARKS = 5000;
const SAFE_USERNAME = /^[A-Za-z0-9_.-]{1,64}$/;

interface Index {
  docs: DocMeta[];
}

export class ReaderError extends Error {}

/** The signed-in user's reader folder. The username never comes from the client. */
export async function currentReader(): Promise<{ username: string; root: string }> {
  const { username } = await validateIdentity();
  if (!SAFE_USERNAME.test(username) || username === "." || username === "..") {
    throw new ReaderError("Invalid username.");
  }
  return { username, root: path.join(dataLocationFromEnv("USER_DATA_DIR", "user-data"), username, "reader") };
}

const indexFile = (root: string) => path.join(root, "index.json");
export const pdfFile = (root: string, id: string) => path.join(root, "files", `${DocIdSchema.parse(id)}.pdf`);
const marksFile = (root: string, id: string) => path.join(root, "marks", `${DocIdSchema.parse(id)}.json`);
export const textFile = (root: string, id: string) => path.join(root, "text", `${DocIdSchema.parse(id)}.json`);

async function readIndex(root: string): Promise<Index> {
  return readJsonFileStrict<Index>(indexFile(root), { docs: [] });
}

export async function listDocuments(): Promise<DocMeta[]> {
  const { username, root } = await currentReader();
  const [index, scope] = await Promise.all([readIndex(root), getMasterSubjectScope(username)]);
  // With no subject set up there is nothing to filter by.
  return index.docs
    .filter((doc) => scope.activeId === null || inMasterSubjectScope(doc, scope))
    .sort((a, b) => (b.openedAt ?? b.createdAt) - (a.openedAt ?? a.createdAt));
}

export async function getDocument(id: string): Promise<{ doc: DocMeta; marks: Mark[] } | null> {
  if (!DocIdSchema.safeParse(id).success) return null;
  const { root } = await currentReader();
  const doc = (await readIndex(root)).docs.find((item) => item.id === id);
  if (!doc) return null;
  const { marks } = await readJsonFileStrict<{ marks: Mark[] }>(marksFile(root, id), { marks: [] });
  return { doc, marks };
}

/** Streams an upload to disk, checks that it looks like a PDF, then adds it to the library. */
export async function addDocument(title: string, body: ReadableStream<Uint8Array>): Promise<DocMeta> {
  const { username, root } = await currentReader();
  const id = randomUUID();
  const target = pdfFile(root, id);
  const temp = `${target}.upload`;
  await fs.mkdir(path.dirname(target), { recursive: true });

  let size = 0;
  const limit = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      size += chunk.length;
      if (size > MAX_PDF_BYTES) done(new ReaderError(`PDFs must be ${MAX_PDF_BYTES / 1024 / 1024} MB or smaller.`));
      else done(null, chunk);
    },
  });

  try {
    await pipeline(Readable.fromWeb(body as NodeWebStream<Uint8Array>), limit, createWriteStream(temp, { flags: "wx" }));
    const handle = await fs.open(temp, "r");
    const head = Buffer.alloc(1024);
    try {
      await handle.read(head, 0, head.length, 0);
    } finally {
      await handle.close();
    }
    if (!head.includes("%PDF-")) throw new ReaderError("That file is not a PDF.");
    await fs.rename(temp, target);

    const { activeId } = await getMasterSubjectScope(username);
    const doc: DocMeta = {
      id, title, size, pages: null, starred: false, createdAt: Date.now(),
      openedAt: null, page: 1, offset: 0, markCount: 0, masterSubjectId: activeId,
    };
    await updateJsonFile<Index>(indexFile(root), { docs: [] }, (index) => ({ docs: [...index.docs, doc] }));
    return doc;
  } catch (error) {
    await fs.rm(temp, { force: true });
    await fs.rm(target, { force: true });
    throw error;
  }
}

export async function patchDocument(id: string, patch: Partial<DocMeta>): Promise<void> {
  const { root } = await currentReader();
  await updateJsonFile<Index>(indexFile(root), { docs: [] }, (index) => {
    if (!index.docs.some((doc) => doc.id === id)) throw new ReaderError("This document no longer exists.");
    return { docs: index.docs.map((doc) => (doc.id === id ? { ...doc, ...patch, id } : doc)) };
  });
}

export async function removeDocument(id: string): Promise<void> {
  const { root } = await currentReader();
  const files = [pdfFile(root, id), marksFile(root, id), textFile(root, id)];
  await updateJsonFile<Index>(indexFile(root), { docs: [] }, (index) => ({
    docs: index.docs.filter((doc) => doc.id !== id),
  }));
  await Promise.all(files.map((file) => fs.rm(file, { force: true })));
}

/** Applies changes mark by mark, so two devices editing one document do not overwrite each other. */
export async function changeMarks(id: string, ops: MarkOp[]): Promise<void> {
  const { root } = await currentReader();
  if (!(await readIndex(root)).docs.some((doc) => doc.id === id)) {
    throw new ReaderError("This document no longer exists.");
  }
  const next = await updateJsonFile<{ marks: Mark[] }>(marksFile(root, id), { marks: [] }, (current) => {
    const marks = applyOps(current.marks, ops);
    if (marks.length > MAX_MARKS) throw new ReaderError("This document has reached its limit of marks.");
    return { marks };
  });
  await patchDocument(id, { markCount: next.marks.length });
}
