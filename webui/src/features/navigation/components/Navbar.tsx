// src/features/navigation/components/Navbar.tsx
/**
 * Main Navigation Bar - Server Component.
 * Below xl: menu drawer, brand with the current location under it, search, user.
 * From xl: brand, area links with the current area marked, search, model, theme, user.
 * Below md, subject, model and theme are inside the drawer.
 */
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { ModelProfileSwitcher } from "@/features/ai/components/model-profile-switcher";
import { MasterSubjectSwitcher } from "@/features/master-subject/components/master-subject-switcher";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { NavLocationLabel } from "./NavLocationLabel";
import { NavSearch } from "./NavSearch";
import { NavbarSlot } from "./NavbarSlot";
import { AreaLinks } from "./AreaLinks";
import { MobileNavigation } from "./MobileNavigation";
import { RouteTracker } from "./RouteTracker";
import { UserMenu } from "@/features/identity/components/UserMenu";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getPages } from "@/features/masteradmin/admin/actions/page-actions";
import { APP_NAME } from "@/lib/site";
import { hasAdminRole } from "@/features/auth/lib/policy";
import type { PageData } from "../types";

export async function Navbar() {
  const identity = await validateIdentity();
  const [pagesFetched, masterSubjects] = await Promise.all([
    getPages(),
    getMasterSubjectsForUser(identity.username),
  ]);
  let pagesData = pagesFetched;
  const isAdmin = hasAdminRole(identity.groups);
  if (!isAdmin) {
    pagesData = pagesData.filter((p) => !p.tags?.includes("admin"));
  }
  const pages = (pagesData as PageData[]).map(({ title, href, description }) => ({
    title,
    href: /^(\/|https?:)/.test(href) ? href : `/${href}`,
    description: description ?? "",
  }));

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <RouteTracker />
      <div className="flex h-16 items-center justify-between gap-1 px-2 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-4">
          <MobileNavigation pages={pages} isAdmin={isAdmin}>
            {/* A switcher renders nothing until it has loaded, so its label hides with it. */}
            <div className="flex items-center gap-2 [&:has(>div:empty)]:hidden">
              <span className="w-14 shrink-0 text-xs text-muted-foreground">Subject</span>
              <div className="min-w-0 flex-1">
                <MasterSubjectSwitcher initial={masterSubjects} />
              </div>
            </div>
            <div className="flex items-center gap-2 [&:has(>div:empty)>span]:invisible">
              <span className="w-14 shrink-0 text-xs text-muted-foreground">Model</span>
              <div className="min-w-0 flex-1">
                <ModelProfileSwitcher />
              </div>
              {/* The theme toggle lives here so the bar has room for page controls. */}
              <div className="shrink-0 [&_button]:size-11">
                <ThemeToggle />
              </div>
            </div>
          </MobileNavigation>
          <div className="min-w-0 xl:shrink-0">
            <Link
              href="/dashboard"
              className="block w-fit min-w-6 max-w-full truncate rounded-md text-lg max-[400px]:text-base font-bold leading-7 tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-xl"
            >
              {APP_NAME}
            </Link>
            <NavLocationLabel />
          </div>
          <AreaLinks isAdmin={isAdmin} />
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <NavbarSlot />
          <NavSearch isAdmin={isAdmin} pages={pages} />
          <div className="hidden md:block">
            <MasterSubjectSwitcher initial={masterSubjects} />
          </div>
          <div className="hidden md:block">
            <ModelProfileSwitcher />
          </div>
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
          <UserMenu identity={identity} />
        </div>
      </div>
    </header>
  );
}
