/** Every page the person may open, with the text the assistant matches against. Client-safe. */
import { buildSearchIndex, type SearchablePage } from "@/features/navigation/lib/nav-index";
import { PAGE_DESCRIPTIONS } from "@/features/navigation/lib/page-descriptions";
import type { SimilarityDoc } from "./similarity";

export interface CataloguePage extends SimilarityDoc {
  href: string;
  area: string;
}

export function buildCatalogue(isAdmin: boolean, pages: (SearchablePage & { tags?: string[] })[]): CataloguePage[] {
  const tags = new Map(pages.map((page) => [page.href, page.tags?.join(" ") ?? ""]));
  return buildSearchIndex(isAdmin, pages).map(({ title, href, area, description }) => ({
    title,
    href,
    area,
    description,
    keywords: `${PAGE_DESCRIPTIONS[href]?.[1] ?? ""} ${tags.get(href) ?? ""}`.trim(),
  }));
}
