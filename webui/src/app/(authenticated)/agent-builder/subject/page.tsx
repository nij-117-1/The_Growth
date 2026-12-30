// src/app/(authenticated)/agent-builder/subject/page.tsx
/** Each skill's subject.md, shared by the agents working in that skill. */
import Link from "next/link";
import { NotebookPen } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { loadSharedFile } from "@/features/agent-builder/actions/memory-actions";
import { SubjectEditor } from "@/features/agent-builder/components/memory/subject-editor";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { subjectFileKey } from "@/features/agent-builder/lib/memory-text";
import { PageHeader } from "@/features/common/components/page-header";
import { EmptyState } from "@/features/common/components/states";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SubjectNotesPage({ searchParams }: { searchParams: Promise<{ skill?: string }> }) {
  const identity = await validateIdentity();
  const [{ subjects, activeId }, { skill }] = await Promise.all([getMasterSubjectsForUser(identity.username), searchParams]);
  const current = subjects.find((s) => s.id === skill) ?? subjects.find((s) => s.id === activeId) ?? subjects[0];
  const file = current ? subjectFileKey(current.id) : null;

  return (
    <div className={PHONE_PAGE}>
      <PageHeader icon={NotebookPen} title="Skill notes" description="One subject.md per skill, shared by the agents working in that skill." />
      {!current || !file ? (
        <EmptyState
          icon={NotebookPen}
          title="No skills yet"
          action={
            <Link href="/skills" className={cn(buttonVariants({ variant: "default" }), "h-11 md:h-8")}>
              Add your first skill
            </Link>
          }
        >
          Each skill has one notes file that its agents read and can add to. Add a skill, then write what they should know, for example &quot;Current focus: chord changes&quot;.
        </EmptyState>
      ) : (
        <>
          <nav aria-label="Skills" className="flex flex-wrap gap-2">
            {subjects.map((s) => (
              <Link
                key={s.id}
                href={`/agent-builder/subject?skill=${encodeURIComponent(s.id)}`}
                aria-current={s.id === current.id ? "page" : undefined}
                className={cn(buttonVariants({ variant: s.id === current.id ? "default" : "outline" }), "h-11 max-w-full md:h-8")}
              >
                <span className="truncate">{s.name}</span>
              </Link>
            ))}
          </nav>
          <SubjectEditor key={file} file={file} saved={await loadSharedFile(file)} />
        </>
      )}
    </div>
  );
}
