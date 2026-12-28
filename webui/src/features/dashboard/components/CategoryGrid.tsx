/**
 * Every app, arranged by goal. Each category is a native <details>, so it opens in place without
 * JavaScript and only one stays open. An open one takes the full row, and the dense grid fills the gap.
 */
import Link from "next/link";
import { ChevronDown, LayoutGrid, Shapes } from "lucide-react";
import { APP_CATEGORIES } from "@/features/navigation/lib/app-categories";
import { CATEGORY_ICONS } from "@/features/navigation/lib/category-nav";
import type { CategorySection } from "@/features/skill-workspace/lib/catalog";
import { cn } from "@/lib/utils";
import type { QuickAction } from "../lib/hubs";

const ABOUT = new Map(APP_CATEGORIES.map((category) => [category.title, category.about]));

export function CategoryGrid({
  categories,
  places = [],
  heading = "Explore by goal",
  headingId = "goals-heading",
}: {
  categories: CategorySection[];
  places?: QuickAction[];
  heading?: string;
  headingId?: string;
}) {
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <h2 id={headingId} className="flex items-center gap-2 text-lg font-semibold">
        <LayoutGrid className="size-5 text-muted-foreground" aria-hidden="true" />
        {heading}
      </h2>
      <ul className="grid grid-flow-row-dense grid-cols-1 items-start gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 2xl:grid-cols-4">
        {categories.map((category) => {
          const Icon = CATEGORY_ICONS[category.title] ?? Shapes;
          return (
            <li key={category.title} id={category.title.toLowerCase().replaceAll(" ", "-")} className="scroll-mt-24 min-w-0 has-[details[open]]:col-span-full">
              <details name="goal" className="group rounded-xl border border-border bg-card open:border-primary/40">
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-xl p-3 outline-none hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{category.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{ABOUT.get(category.title)}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {category.count} {category.count === 1 ? "app" : "apps"}
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                </summary>
                <div className="space-y-4 border-t border-border p-3">
                  {category.groups.map((group) => (
                    <div key={group.name} className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.name}</h3>
                      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                        {group.apps.map((app) => (
                          <li key={app.key} className="min-w-0">
                            <Link href={app.href} className="flex h-full min-h-14 items-start gap-3 rounded-lg border border-border p-3 outline-none hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring">
                              <app.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                              <span className="min-w-0">
                                <span className="block text-sm font-medium">{app.title}</span>
                                <span className="line-clamp-2 text-xs text-muted-foreground">{app.description}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      {places.length > 0 && <ul aria-label="Other places" className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {places.map((place) => (
          <li key={place.href} className="min-w-0">
            <Link href={place.href} className="group flex h-full min-h-16 items-center gap-3 rounded-xl border border-border bg-card p-3 outline-none hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring">
              <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-lg border", place.accent)}>
                <place.icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold group-hover:text-primary">{place.title}</span>
                <span className="hidden text-xs text-muted-foreground sm:block">{place.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>}
    </section>
  );
}
