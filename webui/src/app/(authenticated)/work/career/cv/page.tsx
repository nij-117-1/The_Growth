import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { CareerShell } from "@/features/career/components/CareerShell";
import { CvBuilder } from "@/features/career/components/CvBuilder";
import { readEvidence } from "@/features/career/lib/evidence";
import { readCareer } from "@/features/career/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My CV" };

export default async function CvPage() {
  const { username } = await validateIdentity();
  const [doc, evidence] = await Promise.all([
    readCareer(username).catch((error) => {
      console.error("[career] Could not read the CV:", error);
      return null;
    }),
    readEvidence(username),
  ]);
  const skills = [...new Set(doc?.targets.flatMap((target) => target.skills.filter((s) => s.status === "show").map((s) => s.name)) ?? [])];
  return (
    <CareerShell here="/work/career/cv" title="My CV" intro="Built from your own facts.">
      {doc ? (
        <div className="space-y-3">
          <CvBuilder saved={doc.cv} skills={skills} evidence={evidence} />
          <p className="text-xs text-muted-foreground">
            Shared across all your skills on purpose: it is one CV for one job search. Work lines come from Get known (all skills) and achieved milestones (the skill you are on now). Only your account can see it.
          </p>
        </div>
      ) : (
        <p role="alert" className="rounded-xl border bg-card p-4 text-sm">Your CV could not be loaded. Nothing was changed. Reload the page.</p>
      )}
    </CareerShell>
  );
}
