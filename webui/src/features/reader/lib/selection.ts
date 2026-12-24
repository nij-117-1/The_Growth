/** Turns the browser's text selection into page-relative boxes. Browser only. */
import { clamp, mergeRects } from "./geometry";
import type { Rect } from "../types";

export interface PickedText {
  text: string;
  pages: { page: number; rects: Rect[] }[];
}

export function readSelection(root: HTMLElement): PickedText | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
  const range = selection.getRangeAt(0);
  const byPage = new Map<number, Rect[]>();
  // Measure text nodes one by one: the range's own boxes include whole containers.
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const pageEl = node.parentElement?.closest(".textLayer")?.closest<HTMLElement>("[data-page]");
    if (!pageEl || !range.intersectsNode(node)) continue;
    const part = document.createRange();
    part.selectNodeContents(node);
    if (node === range.startContainer) part.setStart(node, range.startOffset);
    if (node === range.endContainer) part.setEnd(node, range.endOffset);
    const box = pageEl.getBoundingClientRect();
    const rects = byPage.get(Number(pageEl.dataset.page)) ?? [];
    for (const r of part.getClientRects()) {
      const x = clamp((r.left - box.left) / box.width);
      const y = clamp((r.top - box.top) / box.height);
      rects.push({ x, y, w: clamp(r.width / box.width, 0, 1 - x), h: clamp(r.height / box.height, 0, 1 - y) });
    }
    byPage.set(Number(pageEl.dataset.page), rects);
  }
  const pages = [...byPage]
    .map(([page, rects]) => ({ page, rects: mergeRects(rects).slice(0, 300) }))
    .filter((item) => item.rects.length);
  const text = selection.toString().replace(/\s+/g, " ").trim().slice(0, 5000);
  return pages.length && text ? { text, pages } : null;
}
