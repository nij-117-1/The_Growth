import { Fragment } from "react";
import { AreaShell } from "@/components/layout/area-shell";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SubjectScopeProvider } from "@/features/master-subject/components/subject-scope-provider";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";

/**
 * The Learn apps, the Margin Reader and the Learn hub pages. An app gets the Learn category's sidebar, found
 * from the address (AreaShell prefers the category over an area); hub pages get the area's. The page remounts
 * on a subject switch, so no plan, course or result carries over from one skill to another.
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

export default async function LearnLayout({ children }: { children: React.ReactNode }) {
  const identity = await validateIdentity();
  const { activeId, legacyId } = await getMasterSubjectScope(identity.username);
  return (
    <AreaShell areaId="learning">
      {/* `contents` keeps the wrapper out of layout: pages stay flex children of the area shell. */}
      <div className={`contents ${TOUCH_SIZES}`}>
        <SubjectScopeProvider value={{ activeId, legacyId }}>
          {/* Remount on a subject switch so no plan, course or result carries over. */}
          <Fragment key={activeId ?? "none"}>{children}</Fragment>
        </SubjectScopeProvider>
      </div>
    </AreaShell>
  );
}
