/** Reads text, contents and a picture out of an open PDF. Used by the browser and the server index. */
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Heading } from "./ask";

export async function pageText(pdf: PDFDocumentProxy, number: number): Promise<string> {
  const content = await (await pdf.getPage(number)).getTextContent();
  return content.items.map((item) => ("str" in item ? item.str + (item.hasEOL ? " " : "") : "")).join("");
}

export async function readOutline(pdf: PDFDocumentProxy): Promise<Heading[]> {
  type Node = NonNullable<Awaited<ReturnType<PDFDocumentProxy["getOutline"]>>>[number];
  const out: Heading[] = [];
  const visit = async (nodes: Node[], depth: number) => {
    for (const node of nodes) {
      if (out.length >= 500) return;
      try {
        const dest = typeof node.dest === "string" ? await pdf.getDestination(node.dest) : node.dest;
        const ref = dest?.[0];
        if (ref) {
          const index = typeof ref === "number" ? ref : await pdf.getPageIndex(ref);
          out.push({ title: node.title, depth, page: index + 1 });
        }
      } catch {
        // A broken entry is skipped; the rest of the outline still works.
      }
      await visit(node.items as Node[], depth + 1);
    }
  };
  await visit((await pdf.getOutline()) ?? [], 0);
  return out;
}

/** The page as a JPEG (base64, no prefix), large enough to read small print. Browser only. */
export async function pageImage(pdf: PDFDocumentProxy, number: number): Promise<string> {
  const page = await pdf.getPage(number);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: 1600 / Math.max(base.width, base.height) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  await page.render({ canvas, viewport }).promise;
  return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
}
