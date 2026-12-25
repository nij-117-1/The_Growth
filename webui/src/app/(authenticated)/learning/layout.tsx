import { Fragment } from "react";
import { AreaShell } from "@/components/layout/area-shell";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SubjectScopeProvider } from "@/features/master-subject/components/subject-scope-provider";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";

export default async function LearningLayout({ children }: { children: React.ReactNode }) {
  const identity = await validateIdentity();
  const { activeId, legacyId } = await getMasterSubjectScope(identity.username);
  return (
    <AreaShell areaId="learning">
      <SubjectScopeProvider value={{ activeId, legacyId }}>
        {/* Remount on a subject switch so no form or result carries over. */}
        <Fragment key={activeId ?? "none"}>{children}</Fragment>
      </SubjectScopeProvider>
    </AreaShell>
  );
}
