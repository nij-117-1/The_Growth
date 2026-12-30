// src/features/navigation/components/Navbar.tsx
/**
 * Main Navigation Bar - Server Component.
 * Below xl: menu drawer, logo with the current location beside it, search, user.
 * From xl: brand, area links with the current area marked, search, model, theme, user.
 * Below md, the subject or language pair, model and theme are inside the drawer.
 */
import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { ModelProfileSwitcher } from "@/features/ai/components/model-profile-switcher";
import { AreaContextSwitcher } from "./AreaContextSwitcher";
import { getLanguageProfilesForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { NavLocationLabel } from "./NavLocationLabel";
import { SkillBadge } from "./SkillBadge";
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
  const [pagesFetched, masterSubjects, languages] = await Promise.all([
    getPages(),
    getMasterSubjectsForUser(identity.username),
    getLanguageProfilesForCurrentUser(),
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
            <AreaContextSwitcher subjects={masterSubjects} languages={languages} labelled />
            <div className="flex items-center gap-2 [&:has(>div:empty)>span]:invisible">
              <span className="w-14 shrink-0 text-xs text-muted-foreground">Models</span>
              <div className="min-w-0 flex-1">
                <ModelProfileSwitcher />
              </div>
              {/* The theme toggle lives here so the bar has room for page controls. */}
              <div className="shrink-0 [&_button]:size-11">
                <ThemeToggle />
              </div>
            </div>
          </MobileNavigation>
          <div className="group/brand flex min-w-0 items-center gap-2 xl:block xl:shrink-0">
            <Link
              href="/dashboard"
              className="flex w-fit min-w-6 max-w-full items-center gap-2 rounded-md max-xl:min-h-11 max-xl:group-has-[[data-location]]/brand:shrink-0 text-lg max-[400px]:text-base font-bold leading-7 tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-xl"
            >
              <Image src="/icons/icon-192.png" alt="" width={28} height={28} className="size-7 shrink-0 rounded-md" />
              <span className="truncate bg-brand-gradient bg-clip-text text-transparent max-xl:group-has-[[data-location]]/brand:sr-only">{APP_NAME}</span>
            </Link>
            <div className="flex min-w-0 flex-col items-start">
              <NavLocationLabel />
              <SkillBadge subjects={masterSubjects} className="flex text-xs leading-5 md:hidden" />
            </div>
          </div>
          <AreaLinks isAdmin={isAdmin} />
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <NavbarSlot />
          <AreaContextSwitcher subjects={masterSubjects} languages={languages} />
          <NavSearch isAdmin={isAdmin} pages={pages} />
          <div className="hidden md:block">
            <ModelProfileSwitcher />
          </div>
          {/* Theme is in the account menu from md up; below md it stays in the drawer footer. */}
          <UserMenu identity={identity} />
        </div>
      </div>
    </header>
  );
}
