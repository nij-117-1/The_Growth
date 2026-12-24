/**
 * Writes a copy of a PDF with the reader's marks in it. The stored file is never changed.
 *
 *   annotated: marks become standard PDF annotations that other readers can edit or remove.
 *   flat:      marks are drawn into the pages, and comments are listed on extra pages.
 */
import {
  degrees, LineCapStyle, LineJoinStyle, lineTo, moveTo, PDFDocument, PDFHexString, PDFName, popGraphicsState,
  pushGraphicsState, rectangle, rgb, fill, setFillingColor, setGraphicsState, setLineCap, setLineJoin, setLineWidth,
  setStrokingColor, stroke, StandardFonts, type PDFFont, type PDFOperator, type PDFPage,
} from "@cantoo/pdf-lib";
import { compareMarks } from "./geometry";
import type { Mark, MarkColor, Rect } from "../types";

export type ExportMode = "annotated" | "flat";

// Same values as reader.css.
const COLORS: Record<MarkColor, [number, number, number]> = {
  yellow: [0.98, 0.8, 0.08],
  green: [0.29, 0.87, 0.5],
  blue: [0.38, 0.65, 0.98],
  pink: [0.96, 0.45, 0.71],
};

export interface PageBox {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Clockwise display rotation: 0, 90, 180 or 270. */
  rotation: number;
}

/** A point given as fractions of the page as displayed (from top left), in PDF coordinates. */
export function toPdfPoint(box: PageBox, u: number, v: number): [number, number] {
  const { x, y, width: w, height: h } = box;
  if (box.rotation === 90) return [x + v * w, y + u * h];
  if (box.rotation === 180) return [x + (1 - u) * w, y + v * h];
  if (box.rotation === 270) return [x + (1 - v) * w, y + (1 - u) * h];
  return [x + u * w, y + (1 - v) * h];
}

export function pageBox(page: PDFPage): PageBox {
  const crop = page.getCropBox();
  const media = page.getMediaBox();
  // pdf.js shows the part of the crop box that lies inside the media box.
  const x = Math.max(crop.x, media.x);
  const y = Math.max(crop.y, media.y);
  return {
    x,
    y,
    width: Math.min(crop.x + crop.width, media.x + media.width) - x,
    height: Math.min(crop.y + crop.height, media.y + media.height) - y,
    rotation: ((page.getRotation().angle % 360) + 360) % 360,
  };
}

const corners = (box: PageBox, r: Rect) => [
  toPdfPoint(box, r.x, r.y),
  toPdfPoint(box, r.x + r.w, r.y),
  toPdfPoint(box, r.x, r.y + r.h),
  toPdfPoint(box, r.x + r.w, r.y + r.h),
];

/** Width of the page as displayed, which pen and line widths are relative to. */
const shownWidth = (box: PageBox) => (box.rotation % 180 ? box.height : box.width);

function penPoints(box: PageBox, mark: Mark): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < mark.points.length; i += 2) out.push(toPdfPoint(box, mark.points[i], mark.points[i + 1]));
  return out;
}

/** The drawing commands for a highlight, line or pen stroke. */
function markOperators(box: PageBox, mark: Mark): PDFOperator[] {
  const color = rgb(...COLORS[mark.color]);
  if (mark.kind === "highlight") {
    return [
      setFillingColor(color),
      ...mark.rects.flatMap((r) => {
        const points = corners(box, r);
        const xs = points.map((p) => p[0]);
        const ys = points.map((p) => p[1]);
        const [x, y] = [Math.min(...xs), Math.min(...ys)];
        return [rectangle(x, y, Math.max(...xs) - x, Math.max(...ys) - y), fill()];
      }),
    ];
  }
  const lines: [number, number][][] = mark.kind === "ink"
    ? [penPoints(box, mark)]
    : mark.rects.map((r) => {
        const v = r.y + r.h * (mark.kind === "strike" ? 0.55 : 0.95);
        return [toPdfPoint(box, r.x, v), toPdfPoint(box, r.x + r.w, v)];
      });
  return [
    setStrokingColor(color),
    setLineWidth(shownWidth(box) * 0.0025),
    setLineCap(LineCapStyle.Round),
    setLineJoin(LineJoinStyle.Round),
    ...lines.filter((line) => line.length).flatMap(([first, ...rest]) => [
      moveTo(...first),
      // A single tap still leaves a dot.
      ...(rest.length ? rest : [first]).map((p) => lineTo(...p)),
      stroke(),
    ]),
  ];
}

const graphicsState = (doc: PDFDocument, alpha: number) =>
  doc.context.obj({ Type: "ExtGState", BM: "Multiply", ca: alpha, CA: alpha });

function addAnnotation(doc: PDFDocument, page: PDFPage, box: PageBox, mark: Mark) {
  const color = COLORS[mark.color];
  const common = {
    Type: "Annot",
    F: 4, // Printed with the page.
    C: color,
    NM: PDFHexString.fromText(mark.id),
    T: PDFHexString.fromText("Margin"),
    Contents: PDFHexString.fromText(mark.comment),
  };
  let entries: Record<string, unknown>;
  let operators: PDFOperator[];
  let bounds: number[];

  if (mark.kind === "note") {
    const [x, y] = toPdfPoint(box, mark.rects[0].x, mark.rects[0].y);
    bounds = [x - 9, y - 9, x + 9, y + 9];
    entries = { Subtype: "Text", Name: "Note" };
    operators = [
      setFillingColor(rgb(...color)), rectangle(x - 8, y - 8, 16, 16), fill(),
      setStrokingColor(rgb(0, 0, 0)), setLineWidth(1),
      ...[3, -1, -5].flatMap((dy) => [moveTo(x - 5, y + dy), lineTo(x + 5, y + dy), stroke()]),
    ];
  } else {
    const points = mark.kind === "ink" ? penPoints(box, mark) : mark.rects.flatMap((r) => corners(box, r));
    if (!points.length) return;
    const pad = shownWidth(box) * 0.003;
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    bounds = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
    entries = mark.kind === "ink"
      ? { Subtype: "Ink", InkList: [points.flat()], BS: { W: shownWidth(box) * 0.0025 } }
      : {
          Subtype: { highlight: "Highlight", underline: "Underline", strike: "StrikeOut" }[mark.kind],
          QuadPoints: points.flat(),
        };
    operators = markOperators(box, mark);
  }

  const appearance = doc.context.formXObject([pushGraphicsState(), setGraphicsState("GS"), ...operators, popGraphicsState()], {
    BBox: doc.context.obj(bounds),
    Resources: { ExtGState: { GS: graphicsState(doc, mark.kind === "highlight" ? 0.5 : 1) } },
  });
  const annotation = doc.context.obj({
    ...common,
    ...entries,
    Rect: bounds,
    AP: { N: doc.context.register(appearance) },
  } as Parameters<typeof doc.context.obj>[0]);
  page.node.addAnnot(doc.context.register(annotation));
}

/** The built-in PDF font covers Western European text only; anything else shows as "?". */
function printable(font: PDFFont, text: string): string {
  const known = new Set(font.getCharacterSet());
  return Array.from(text.replace(/\s+/g, " "), (c) => (known.has(c.codePointAt(0) ?? 0) ? c : "?")).join("");
}

function wrap(font: PDFFont, text: string, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of printable(font, text).split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    // A word longer than the line, such as a web address, is cut.
    for (const c of word) {
      if (font.widthOfTextAtSize(line + c, size) > width) {
        lines.push(line);
        line = "";
      }
      line += c;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function flatten(doc: PDFDocument, marks: Mark[]) {
  const pages = doc.getPages();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const states = new Map<PDFPage, Map<number, PDFName>>();
  const stateFor = (page: PDFPage, alpha: number) => {
    const known = states.get(page) ?? new Map<number, PDFName>();
    states.set(page, known);
    const name = known.get(alpha) ?? page.node.newExtGState("MarginGS", graphicsState(doc, alpha));
    known.set(alpha, name);
    return name;
  };

  const comments: { number: number; mark: Mark }[] = [];
  for (const mark of marks) {
    const page = pages[mark.page - 1];
    if (!page) continue;
    const box = pageBox(page);
    if (mark.kind !== "note") {
      page.pushOperators(
        pushGraphicsState(),
        setGraphicsState(stateFor(page, mark.kind === "highlight" ? 0.5 : 1)),
        ...markOperators(box, mark),
        popGraphicsState(),
      );
    }
    if (!mark.comment) continue;
    // A numbered tag on the page points to the comment in the list at the end.
    const number = comments.push({ number: comments.length + 1, mark });
    const at = mark.rects[0] ?? { x: mark.points[0] ?? 0, y: mark.points[1] ?? 0 };
    const label = `[${number}]`;
    const u = Math.max(0, Math.min(at.x, 0.95));
    const [x, y] = toPdfPoint(box, u, Math.max(at.y - 0.003, 0.015));
    page.drawText(label, { x, y, size: 9, font, color: rgb(0.75, 0.1, 0.1), rotate: degrees(box.rotation) });
  }

  if (!comments.length) return;
  const [width, height, margin] = [595, 842, 50];
  let sheet = doc.addPage([width, height]);
  let y = height - margin;
  const write = (text: string, size: number, gray = 0) => {
    for (const line of wrap(font, text, size, width - margin * 2)) {
      if (y < margin) {
        sheet = doc.addPage([width, height]);
        y = height - margin;
      }
      sheet.drawText(line, { x: margin, y, size, font, color: rgb(gray, gray, gray) });
      y -= size * 1.4;
    }
  };
  write("Comments", 16);
  for (const { number, mark } of comments) {
    y -= 8;
    write(`[${number}] Page ${mark.page}`, 11);
    if (mark.text) write(`"${mark.text}"`, 10, 0.4);
    write(mark.comment, 11);
  }
}

/** Returns the bytes of a new PDF. Throws for password-protected or unreadable files. */
export async function exportPdf(source: Uint8Array, marks: Mark[], mode: ExportMode): Promise<Uint8Array> {
  const doc = await PDFDocument.load(source, { updateMetadata: false });
  const ordered = [...marks].sort(compareMarks);
  if (mode === "flat") {
    await flatten(doc, ordered);
  } else {
    const pages = doc.getPages();
    for (const mark of ordered) {
      const page = pages[mark.page - 1];
      if (page) addAnnotation(doc, page, pageBox(page), mark);
    }
  }
  return doc.save();
}
