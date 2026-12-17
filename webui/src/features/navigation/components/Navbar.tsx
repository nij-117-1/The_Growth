// src/features/navigation/components/Navbar.tsx
/**
 * Main Navigation Bar - Server Component.
 * Phones: hamburger drawer, brand, search icon, theme, user.
 * Desktop: brand, area links with the current area marked, search, model, theme, user.
 */
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { ModelProfileSwitcher } from "@/features/ai/components/model-profile-switcher";
import { MasterSubjectSwitcher } from "@/features/master-subject/components/master-subject-switcher";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { PageTitle } from "./PageTitle";
import { NavSearch } from "./NavSearch";
import { NavbarSlot } from "./NavbarSlot";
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
  const [pagesFetched, masterSubjects] = await Promise.all([
    getPages(),
    getMasterSubjectsForUser(identity.username),
  ]);
  let pagesData = pagesFetched;
  const isAdmin = identity.groups.some((g) => g.toLowerCase() === "admin");
  if (!isAdmin) {
    pagesData = pagesData.filter((p) => !p.tags?.includes("admin"));
  }
  const rootNode = buildNavigationTree(pagesData as PageData[]);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <RouteTracker />
      <div className="flex h-(--navbar-height) items-center justify-between gap-1 px-2 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-4">
          <MobileNavigation rootNode={rootNode} identity={identity} isAdmin={isAdmin}>
            <div className="sm:hidden">
              <MasterSubjectSwitcher initial={masterSubjects} />
            </div>
            <div className="sm:hidden">
              <ModelProfileSwitcher />
            </div>
            {/* Phones: the theme toggle lives here so the bar has room for page controls. */}
            <div className="flex items-center justify-between sm:hidden">
              <span className="text-sm text-muted-foreground">Theme</span>
              <ThemeToggle />
            </div>
          </MobileNavigation>
          <Link
            href="/dashboard"
            className="shrink-0 rounded-md text-lg font-bold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-xl"
          >
            {APP_NAME}
          </Link>
          <AreaLinks isAdmin={isAdmin} />
          <span className="hidden 2xl:inline">
            <PageTitle />
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <NavbarSlot />
          <NavSearch rootNode={rootNode} />
          <div className="hidden sm:block">
            <MasterSubjectSwitcher initial={masterSubjects} />
          </div>
          <div className="hidden sm:block">
            <ModelProfileSwitcher />
          </div>
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <UserMenu identity={identity} />
        </div>
      </div>
    </header>
  );
}
