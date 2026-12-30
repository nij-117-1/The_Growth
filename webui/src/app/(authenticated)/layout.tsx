// src/app/(authenticated)/layout.tsx
/**
 * Authenticated Layout Component.
 * Fixed side-space constraints by switching from a fixed-width container to 
 * a fluid width container layout, allowing full horizontal responsiveness.
 */
import { cookies } from "next/headers";
import { questLook } from "@/features/activity-log/lib/settings";
import { readQuestSettings } from "@/features/activity-log/lib/store";
import { Navbar } from "@/features/navigation/components/Navbar";
import { SidebarPreferenceProvider } from "@/components/layout/sidebar-preference";
import { ActiveSkillProvider } from "@/features/master-subject/components/active-skill";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { PageTitleProvider } from "@/features/navigation/components/page-title-context";
import { requireAccountReady, validateIdentity } from "@/features/identity/lib/auth-guard";
import { VoiceProvider } from "@/features/voice/context/voice-context";
import { getVoiceStatus } from "@/features/voice/lib/status";
import { GlobalAlerts } from "@/features/tools/reminders/components/GlobalAlerts";
import { SessionKeeper } from "@/features/auth/components/session-keeper";
import { SkillFocusProvider } from "@/features/skill-workspace/components/SkillFocus";
import { SKILL_FOCUS_COOKIE } from "@/features/skill-workspace/lib/focus";
import { skillFocusFor } from "@/features/skill-workspace/lib/focus-state";

interface AuthenticatedLayoutProps {
  children: React.ReactNode;
}

export default async function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const cookieStore = await cookies();
  // Lookups that don't depend on each other run together instead of one after another.
  const [, voice, { username }] = await Promise.all([
    requireAccountReady(),
    getVoiceStatus(),
    validateIdentity(),
  ]);
  const sidebar = cookieStore.get("sidebar_state")?.value;
  // The skill an app was opened from, if any. Its apps are the only ones the sidebars list.
  const focusId = cookieStore.get(SKILL_FOCUS_COOKIE)?.value;
  const [questSettings, focus, { activeId }] = await Promise.all([
    readQuestSettings(username),
    focusId ? skillFocusFor(username, focusId).catch(() => null) : Promise.resolve(null),
    getMasterSubjectScope(username),
  ]);
  const quest = questLook(questSettings);

  return (
    <VoiceProvider status={voice}>
    <PageTitleProvider>
    <SidebarPreferenceProvider initial={sidebar === "true" ? true : sidebar === "false" ? false : null}>
      <SkillFocusProvider value={focus}>
      <ActiveSkillProvider value={activeId}>
      {/* globals.css themes the whole page, popups included, when this attribute exists. */}
      <div data-quest-ui={quest ? "" : undefined} className="relative flex min-h-screen flex-col bg-background">
        <SessionKeeper />
        <a
          href="#main-content"
          className="sr-only rounded-md bg-background text-sm font-medium focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[60] focus:inline-flex focus:min-h-11 focus:items-center focus:px-4 focus:py-3 focus:ring-2 focus:ring-ring"
        >
          Skip to content
        </a>
        {/* Global Application Navigation */}
        <Navbar />
        {/* Reminder and countdown alerts on every page. */}
        <GlobalAlerts />
        
        {/* Core Content Area 
          FIXED: Removed 'container mx-auto' to enable full-bleed edge-to-edge layouts.
          Added 'w-full px-6 lg:px-8' for clean, dynamic responsive side padding.
        */}
        <main id="main-content" tabIndex={-1} className="flex-1 w-full outline-none pb-[max(1.5rem,env(safe-area-inset-bottom))] px-4 py-6 sm:px-6 sm:py-8 md:px-8 lg:px-12 sm:max-md:pl-[max(1.5rem,env(safe-area-inset-left))] sm:max-md:pr-[max(1.5rem,env(safe-area-inset-right))] md:max-lg:pl-[max(2rem,env(safe-area-inset-left))] md:max-lg:pr-[max(2rem,env(safe-area-inset-right))] sm:max-lg:pb-[max(2rem,env(safe-area-inset-bottom))]">
          {children}
        </main>
      </div>
      </ActiveSkillProvider>
      </SkillFocusProvider>
    </SidebarPreferenceProvider>
    </PageTitleProvider>
    </VoiceProvider>
  );
}