import { Fragment } from "react";
import { AreaShell } from "@/components/layout/area-shell";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SubjectScopeProvider } from "@/features/master-subject/components/subject-scope-provider";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";

/**
 * Remember apps come from Learning and Mind Gym. The sidebar is the Remember category, found from the address
 * (AreaShell prefers the category over an area). The subject-switch remount is the one the Learning area had,
 * so no memory set, quiz or result carries over from one skill to another.
 */
export default async function RememberLayout({ children }: { children: React.ReactNode }) {
  const identity = await validateIdentity();
  const { activeId, legacyId } = await getMasterSubjectScope(identity.username);
  return (
    <AreaShell>
      <SubjectScopeProvider value={{ activeId, legacyId }}>
        {/* Remount on a subject switch so no form or result carries over. */}
        <Fragment key={activeId ?? "none"}>{children}</Fragment>
      </SubjectScopeProvider>
    </AreaShell>
  );
}
