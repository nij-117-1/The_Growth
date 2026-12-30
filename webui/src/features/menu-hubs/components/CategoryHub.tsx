// src/features/menu-hubs/components/CategoryHub.tsx
/**
 * The menu hub for one catalogue category (General, Personal). Server component: the apps and their
 * icons come from the catalogue, and the search and filter come from the shared MenuHub.
 */
import Link from "next/link";
import { Shapes } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { APP_CATEGORIES } from "@/features/navigation/lib/app-categories";
import { CATEGORY_ICONS } from "@/features/navigation/lib/category-nav";
import { MenuHub } from "@/features/menu-hubs/components/MenuHub";
import { groupsFromCategory } from "@/features/menu-hubs/lib/hub-groups";
import type { CategorySection } from "@/features/skill-workspace/lib/catalog";

export function CategoryHub({ hubId, category }: { hubId: string; category: CategorySection }) {
  const about = APP_CATEGORIES.find((entry) => entry.title === category.title)?.about;
  const Icon = CATEGORY_ICONS[category.title] ?? Shapes;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {/* The h1 names the page; an empty navbar title avoids repeating it. */}
      <SetPageTitle title="" />
      <PageHeader
        icon={Icon}
        title={category.title}
        description={about ?? `${category.title} apps`}
        actions={
          <Link
            href="/dashboard?view=overview"
            className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
          >
            Back to Overview
          </Link>
        }
      />
      <MenuHub
        hubId={hubId}
        groups={groupsFromCategory(category)}
        searchLabel={`Search ${category.title.toLowerCase()} apps`}
        placeholder="Search by name or need"
        searchExample="notes"
        emptyState={
          <div className="space-y-3 rounded-xl border border-dashed border-border p-6 text-center">
            <p className="text-sm">No apps here yet.</p>
            <Link
              href="/dashboard?view=overview"
              className="inline-flex min-h-11 items-center justify-center font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
            >
              Add apps from Overview
            </Link>
          </div>
        }
      />
    </div>
  );
}
