import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { KnownApp } from "@/features/path/known/components/KnownApp";
import { SamplePage } from "@/features/path/known/components/SamplePage";
import { readKnown } from "@/features/path/known/lib/store";
import { activePath } from "@/features/path/lib/paths";
import { readPaths } from "@/features/path/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { ProjectsFrame } from "@/features/work/projects/components/ProjectsFrame";

export const dynamic = "force-dynamic";

const DESCRIPTION = "Keep a list of your real work, find a next step, and make a one-page profile.";

export const metadata: Metadata = {
  title: "Get known | Projects",
  description: DESCRIPTION,
};

async function load(username: string) {
  try {
    const path = activePath(await readPaths(username));
    if (!path) return { path: null, doc: null };
    return { path, doc: await readKnown(username) };
  } catch (error) {
    console.error("[path/known] Could not load:", error);
    return null;
  }
}

export default async function GetKnownPage() {
  const { username } = await validateIdentity();
  const data = await load(username);

  return (
    <>
      <SetPageTitle title="Projects" />
      <ProjectsFrame mode="known" description={DESCRIPTION}>
        <div className="mx-auto w-full max-w-7xl space-y-4">
          <p className="text-sm text-muted-foreground">
            Write down your real work, pick a next step, and make a one-page profile. Nothing is published for you.
          </p>
          {data === null ? (
            <p role="alert" className="rounded-xl border bg-card p-4 text-sm text-destructive">
              Your work could not be loaded. It has not been deleted. Reload to try again.
            </p>
          ) : data.path === null ? (
            <>
            <section className="space-y-3 rounded-xl border bg-card p-6">
              <h2 className="font-semibold">First, set where you want to go</h2>
              <p className="text-sm text-muted-foreground">
                Your list is kept for one path, for example “become a great teacher”. Make your path, then come back to add your first
                talk, project or competition.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild className="h-11">
                  <Link href="/path/map">Make my path</Link>
                </Button>
                <Button asChild variant="outline" className="h-11">
                  <Link href="/learn/milestones">See my skill portfolio</Link>
                </Button>
              </div>
            </section>
            <SamplePage />
            </>
          ) : (
            <KnownApp
              key={data.path.id}
              path={{ id: data.path.id, goal: data.path.goal, field: data.path.field, pack: data.path.pack }}
              entries={data.doc.entries.filter((entry) => entry.pathId === data.path.id)}
              profile={data.doc.profiles.find((profile) => profile.pathId === data.path.id) ?? null}
              today={dateKey(new Date())}
            />
          )}
        </div>
      </ProjectsFrame>
    </>
  );
}
