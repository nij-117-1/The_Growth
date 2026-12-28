/**
 * The Overview's entry points to Personal and General: one card each, with a preview of its apps.
 * A card opens the category's own dashboard, which lists every app in it.
 */
import Link from "next/link";
import { ArrowRight, LayoutGrid, Shapes } from "lucide-react";
import { APP_CATEGORIES } from "@/features/navigation/lib/app-categories";
import { CATEGORY_ICONS, categoryHref } from "@/features/navigation/lib/category-nav";
import type { CategorySection } from "@/features/skill-workspace/lib/catalog";

const ABOUT = new Map(APP_CATEGORIES.map((category) => [category.title, category.about]));
const PREVIEW = 4;

export function CategoryCards({ categories }: { categories: CategorySection[] }) {
  return (
    <section aria-labelledby="goals-heading" className="space-y-3">
      <h2 id="goals-heading" className="flex items-center gap-2 text-lg font-semibold">
        <LayoutGrid className="size-5 text-muted-foreground" aria-hidden="true" />
        Explore by goal
      </h2>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {categories.map((category) => {
          const Icon = CATEGORY_ICONS[category.title] ?? Shapes;
          const names = category.groups.flatMap((group) => group.apps.map((app) => app.title));
          const more = names.length - PREVIEW;
          return (
            <li key={category.title} className="min-w-0">
              <Link
                href={categoryHref(category.title)}
                className="group flex h-full min-h-28 flex-col gap-3 rounded-2xl border border-border bg-card p-4 outline-none hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring sm:p-5"
              >
                <span className="flex items-center gap-3">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-semibold group-hover:text-primary">{category.title}</span>
                    <span className="block text-sm text-muted-foreground">{ABOUT.get(category.title)}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-primary transition-transform motion-reduce:transition-none group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
                <span className="mt-auto text-xs text-muted-foreground">
                  {category.count} {category.count === 1 ? "app" : "apps"}
                  {names.length > 0 && `: ${names.slice(0, PREVIEW).join(", ")}${more > 0 ? ` and ${more} more` : ""}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
