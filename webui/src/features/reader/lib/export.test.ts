/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/reader/lib/export.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { degrees, PDFDocument } from "@cantoo/pdf-lib";
import { exportPdf, toPdfPoint } from "./export";
import type { Mark } from "../types";

const mark = (page: number, extra: Partial<Mark>): Mark => ({
  id: crypto.randomUUID(), page, kind: "highlight", color: "yellow", rects: [{ x: 0.1, y: 0.2, w: 0.5, h: 0.03 }],
  points: [], text: "quoted", comment: "", createdAt: 1, ...extra,
});

test("toPdfPoint follows page rotation", () => {
  const box = { x: 10, y: 20, width: 100, height: 200 };
  // The displayed top left corner is a different corner of the page at each rotation.
  assert.deepEqual(toPdfPoint({ ...box, rotation: 0 }, 0, 0), [10, 220]);
  assert.deepEqual(toPdfPoint({ ...box, rotation: 90 }, 0, 0), [10, 20]);
  assert.deepEqual(toPdfPoint({ ...box, rotation: 180 }, 0, 0), [110, 20]);
  assert.deepEqual(toPdfPoint({ ...box, rotation: 270 }, 0, 0), [110, 220]);
});

async function sample() {
  const doc = await PDFDocument.create();
  for (const angle of [0, 90, 180, 270]) doc.addPage([400, 600]).setRotation(degrees(angle));
  return doc.save();
}

const marks = [
  mark(1, { comment: "नमस्ते and a long comment ".repeat(20) }),
  mark(2, { kind: "underline" }),
  mark(3, { kind: "ink", rects: [], points: [0.1, 0.1, 0.4, 0.3] }),
  mark(4, { kind: "note", rects: [{ x: 0.5, y: 0.5, w: 0, h: 0 }], comment: "note" }),
  mark(9, {}),
];

test("annotated keeps marks as annotations", async () => {
  const out = await PDFDocument.load(await exportPdf(await sample(), marks, "annotated"));
  const counts = out.getPages().map((page) => page.node.Annots()?.size() ?? 0);
  assert.deepEqual(counts, [1, 1, 1, 1]);
  assert.equal(out.getPageCount(), 4);
});

test("flat draws into the page and lists comments at the end", async () => {
  const out = await PDFDocument.load(await exportPdf(await sample(), marks, "flat"));
  assert.ok(out.getPageCount() > 4);
  for (const page of out.getPages()) assert.equal(page.node.Annots()?.size() ?? 0, 0);
});
