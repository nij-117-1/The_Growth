/** Read-only tools over the user's PDF library. Same folder and subject scope as the reader pages. */
import path from "node:path";
import { z } from "zod";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import { rankPages, tokenize } from "@/features/reader/lib/ask";
import { pageTexts } from "@/features/reader/lib/text-index";
import type { DocMeta, Mark } from "@/features/reader/types";
import { readJsonFileStrict } from "@/features/user-data/lib/json-file";
import { dataLocationFromEnv } from "@/lib/data-dir";
import { readTool } from "../../define";
import { clip, slicePages, snippet } from "./text";

const SAFE_USERNAME = /^[A-Za-z0-9_.-]{1,64}$/;
const docId = z.uuid().describe("Document id from reading_list_documents");

function readerRoot(username: string): string {
  if (!SAFE_USERNAME.test(username) || username === "." || username === "..") throw new Error("Invalid username.");
  return path.join(dataLocationFromEnv("USER_DATA_DIR", "user-data"), username, "reader");
}

async function visibleDocs(username: string): Promise<DocMeta[]> {
  const root = readerRoot(username);
  const [index, scope] = await Promise.all([
    readJsonFileStrict<{ docs: DocMeta[] }>(path.join(root, "index.json"), { docs: [] }),
    getMasterSubjectScope(username),
  ]);
  return index.docs
    .filter((doc) => scope.activeId === null || inMasterSubjectScope(doc, scope))
    .sort((a, b) => (b.openedAt ?? b.createdAt) - (a.openedAt ?? a.createdAt));
}

async function findDoc(username: string, id: string): Promise<DocMeta> {
  const doc = (await visibleDocs(username)).find((item) => item.id === id);
  if (!doc) throw new Error("No such document in the current subject.");
  return doc;
}

/** Page text, extracted from the PDF on first use and cached the way reader questions do it. */
async function textOf(username: string, id: string): Promise<string[]> {
  await findDoc(username, id);
  try {
    return await pageTexts(readerRoot(username), id, () => {});
  } catch (error) {
    // File system errors carry server paths, so they are not passed on.
    console.error("Could not read PDF text", error);
    throw new Error("The text of this PDF could not be read. It may be damaged or password protected.");
  }
}

export function readingTools(username: string) {
  return {
    reading_list_documents: readTool({
      id: "reading_list_documents",
      description: "List the user's PDFs, most recently opened first, with reading position and mark count.",
      input: z.object({ title: z.string().trim().max(200).optional().describe("Only titles containing this") }),
      run: async ({ title }) => {
        const needle = title?.toLowerCase();
        const docs = (await visibleDocs(username)).filter((d) => !needle || d.title.toLowerCase().includes(needle));
        return {
          total: docs.length,
          documents: docs.slice(0, 40).map((d) => ({
            id: d.id, title: d.title, pages: d.pages, current_page: d.page, opened: d.openedAt !== null,
            starred: d.starred, marks: d.markCount, link: `/reader/${d.id}`,
          })),
        };
      },
    }),
    reading_search: readTool({
      id: "reading_search",
      description: "Find the pages of one PDF that best match some words. Returns page numbers and short passages.",
      input: z.object({ document_id: docId, query: z.string().trim().min(2).max(300).describe("Words to find") }),
      run: async ({ document_id, query }) => {
        const pages = await textOf(username, document_id);
        const numbered = pages.map((text, i) => ({ page: i + 1, text }));
        const terms = tokenize(query);
        return {
          page_count: pages.length,
          has_text: pages.some((text) => text.trim()),
          matches: rankPages(numbered, query).slice(0, 8).map((page) => ({ page, passage: snippet(pages[page - 1], terms) })),
        };
      },
    }),
    reading_read_pages: readTool({
      id: "reading_read_pages",
      description: "Read the text of up to 5 consecutive pages of one PDF.",
      input: z.object({
        document_id: docId,
        from: z.number().int().min(1).max(20_000).describe("First page"),
        to: z.number().int().min(1).max(20_000).optional().describe("Last page, at most 4 after the first"),
      }),
      run: async ({ document_id, from, to }) => {
        const pages = await textOf(username, document_id);
        if (from > pages.length) throw new Error(`This document has ${pages.length} pages.`);
        return { page_count: pages.length, pages: slicePages(pages, from, to ?? from) };
      },
    }),
    reading_list_marks: readTool({
      id: "reading_list_marks",
      description: "List the user's highlights, underlines and notes in one PDF, in page order.",
      input: z.object({
        document_id: docId,
        offset: z.number().int().min(0).max(5000).default(0).describe("Marks to skip, for the next batch"),
      }),
      run: async ({ document_id, offset }) => {
        await findDoc(username, document_id);
        const file = path.join(readerRoot(username), "marks", `${document_id}.json`);
        const { marks } = await readJsonFileStrict<{ marks: Mark[] }>(file, { marks: [] });
        // Pen drawings carry no words, so they are left out.
        const worded = marks.filter((m) => m.kind !== "ink").sort((a, b) => a.page - b.page || a.createdAt - b.createdAt);
        return {
          total: worded.length,
          drawings: marks.length - worded.length,
          marks: worded.slice(offset, offset + 50).map((m) => ({
            page: m.page, kind: m.kind, color: m.color, text: clip(m.text, 500), comment: clip(m.comment, 500),
          })),
        };
      },
    }),
  };
}
