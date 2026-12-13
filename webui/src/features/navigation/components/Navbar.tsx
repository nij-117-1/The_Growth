// src/features/navigation/components/Navbar.tsx
/**
 * Main Navigation Bar - Server Component.
 * Phones: hamburger drawer, brand, search icon, theme, user.
 * Desktop: brand, area links with the current area marked, search, model, theme, user.
 */
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { ModelProfileSwitcher } from "@/features/ai/components/model-profile-switcher";
import { PageTitle } from "./PageTitle";
import { NavSearch } from "./NavSearch";
import { AreaLinks } from "./AreaLinks";
import { MobileNavigation } from "./MobileNavigation";
import { RouteTracker } from "./RouteTracker";
import { UserMenu } from "@/features/identity/components/UserMenu";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getPages } from "@/features/masteradmin/admin/actions/page-actions";
import { buildNavigationTree } from "../lib/build-navigation-tree";
import { APP_NAME } from "@/lib/site";
import type { PageData } from "../types";

export async function Navbar() {
  const identity = await validateIdentity();
  let pagesData = await getPages();
  const isAdmin = identity.groups.some((g) => g.toLowerCase() === "admin");
  if (!isAdmin) {
    pagesData = pagesData.filter((p) => !p.tags?.includes("admin"));
  }
  const rootNode = buildNavigationTree(pagesData as PageData[]);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <RouteTracker />
      <div className="flex h-(--navbar-height) items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-4">
          <MobileNavigation rootNode={rootNode} identity={identity} isAdmin={isAdmin}>
            <div className="sm:hidden">
              <ModelProfileSwitcher />
            </div>
          </MobileNavigation>
          <Link
            href="/dashboard"
            className="shrink-0 rounded-md text-xl font-bold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {APP_NAME}
          </Link>
          <AreaLinks isAdmin={isAdmin} />
          <span className="hidden 2xl:inline">
            <PageTitle />
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <NavSearch rootNode={rootNode} />
          <div className="hidden sm:block">
            <ModelProfileSwitcher />
          </div>
          <ThemeToggle />
          <UserMenu identity={identity} />
        </div>
      </div>
    </header>
  );
}
