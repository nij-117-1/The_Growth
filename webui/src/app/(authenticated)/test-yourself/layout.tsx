import { Fragment } from "react";
import { AreaShell } from "@/components/layout/area-shell";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SubjectScopeProvider } from "@/features/master-subject/components/subject-scope-provider";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";

/**
 * Test yourself apps come from Practice, My Path, Mind Gym and Learning. The sidebar is the Test yourself
 * category, found from the address (AreaShell prefers the category over an area).
 *
 * Tablets and landscape phones (md to lg): the shared controls shrink to mouse sizes from `sm` or `md` up,
 * so keep 44px touch targets and 16px field text (smaller text makes iOS zoom on focus) here.
 */
const TOUCH_SIZES = [
  "md:max-lg:[&_textarea]:text-base",
  "md:max-lg:[&_input]:text-base",
  "md:max-lg:[&_select]:text-base",
  "md:max-lg:[&_input:not([type=checkbox],[type=radio],[type=range])]:min-h-11",
  "md:max-lg:[&_[data-slot=select-trigger]]:min-h-11",
  "md:max-lg:[&_[data-slot=button]:not([data-size^=icon])]:min-h-11",
  "md:max-lg:[&_[data-slot=button][data-size=icon-sm]]:size-11",
].join(" ");

export default async function TestYourselfLayout({ children }: { children: React.ReactNode }) {
  const identity = await validateIdentity();
  const { activeId, legacyId } = await getMasterSubjectScope(identity.username);
  return (
    <AreaShell>
      {/* `contents` keeps the wrapper out of layout: pages stay flex children of the area shell. */}
      <div className={`contents ${TOUCH_SIZES}`}>
        <SubjectScopeProvider value={{ activeId, legacyId }}>
          {/* Remount on a subject switch so no form or result carries over (Challenges came from the Learning area). */}
          <Fragment key={activeId ?? "none"}>{children}</Fragment>
        </SubjectScopeProvider>
      </div>
    </AreaShell>
  );
}
