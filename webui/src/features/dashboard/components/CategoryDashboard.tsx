/**
 * A category's own dashboard (Personal, General): its apps under their group names, as tiles.
 * The sidebar is the category's, from the layout of its folder.
 */
import Link from "next/link";
import { APP_CATEGORIES } from "@/features/navigation/lib/app-categories";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { CATEGORY_ICONS } from "@/features/navigation/lib/category-nav";
import type { CategorySection } from "@/features/skill-workspace/lib/catalog";
import { Shapes } from "lucide-react";

export function CategoryDashboard({ category }: { category: CategorySection }) {
  const about = APP_CATEGORIES.find((entry) => entry.title === category.title)?.about;
  const Icon = CATEGORY_ICONS[category.title] ?? Shapes;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {/* The h1 names the page; an empty navbar title avoids repeating it. */}
      <SetPageTitle title="" />
      <header className="space-y-1">
        <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
          <Icon className="size-7 text-primary" aria-hidden="true" />
          {category.title}
        </h1>
        {about && <p className="text-muted-foreground">{about}</p>}
        <p className="text-sm text-muted-foreground">
          {category.count} {category.count === 1 ? "app" : "apps"} ·{" "}
          <Link href="/dashboard?view=overview" className="font-medium text-primary underline-offset-4 hover:underline max-sm:inline-flex max-sm:min-h-11 max-sm:items-center">
            Back to Overview
          </Link>
        </p>
      </header>

      {category.count === 0 && <p className="text-sm text-muted-foreground">No apps here yet.</p>}

      {category.groups.map((group, index) => (
        <section key={group.name} aria-labelledby={`group-${index}`} className="space-y-3">
          <h2 id={`group-${index}`} className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {group.name}
          </h2>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4">
            {group.apps.map((app) => (
              <li key={app.key} className="min-w-0">
                <Link
                  href={app.href}
                  className="group flex h-full min-h-24 flex-col items-center gap-2 rounded-2xl border border-border bg-card px-2 py-3 text-center outline-none hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring sm:min-h-28 sm:items-start sm:p-4 sm:text-left"
                >
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <app.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 max-sm:w-full">
                    <span className="line-clamp-2 break-words text-xs font-semibold group-hover:text-primary sm:text-sm">{app.title}</span>
                    <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground max-sm:hidden">{app.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
