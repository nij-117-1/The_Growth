import Link from "next/link";
import { Metadata } from "next";
import { Brain } from "lucide-react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { DueBanner } from "@/features/learning/memory-revision/components/DueBanner";
import { loadDueQueueAction, loadMemorySetsAction } from "@/features/learning/memory-revision/actions/crud";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Memory Revision | Learning",
  description: "Saved memory sets with hooks and retention plans, scheduled for revision.",
};

export default async function MemoryRevisionPage() {
  const [{ sets, asOf }, queue] = await Promise.all([loadMemorySetsAction(), loadDueQueueAction()]);
  const dueCount = sets.filter((set) => Date.parse(set.dueAt) <= asOf).length;
  // Due sets first (most overdue first), then the rest by next revision date.
  const ordered = [...sets].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 max-md:space-y-4">
      <SetPageTitle title="Memory Revision" />
      <header className="flex flex-col gap-3 max-md:flex-row max-md:items-center max-md:justify-between sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Memory Revision</h1>
          <p className={cn("max-w-2xl text-sm text-muted-foreground", sets.length > 0 && "max-md:hidden")}>
            Test yourself on your saved mnemonic sets just before you would forget them.
          </p>
        </div>
        <Button
          asChild
          className={cn(
            "h-11 sm:h-11 md:h-9",
            sets.length > 0 && "max-md:border-border max-md:bg-background max-md:text-foreground",
            sets.length === 0 && "max-md:hidden",
          )}
        >
          <Link href="/learning/memory-helper">Create a set</Link>
        </Button>
      </header>

      <DueBanner queue={queue} totalSets={sets.length} />

      <p className="text-sm text-muted-foreground" role="status">
        {sets.length} saved · {dueCount} due for revision
      </p>

      {sets.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <Brain className="h-8 w-8 text-muted-foreground/50" aria-hidden />
            <p className="text-sm font-medium">No saved sets yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Create mnemonics, then choose “Save for revision” to keep them here.
            </p>
            <Button asChild variant="outline" className="mt-2 h-11 max-md:w-full max-md:border-transparent max-md:bg-primary max-md:text-primary-foreground sm:h-11 md:h-9">
              <Link href="/learning/memory-helper">Go to Memory Helper</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {ordered.map((set) => {
            const due = Date.parse(set.dueAt) <= asOf;
            return (
              <li key={set.id}>
                <Link href={`/learning/memory-revision/${set.id}`} className="block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Card className="h-full transition-colors hover:border-primary/40">
                    <CardContent className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="min-w-0 break-words font-semibold leading-snug">{set.title}</h2>
                        {due ? (
                          <Badge>Due</Badge>
                        ) : (
                          <Badge variant="secondary">
                            {new Date(set.dueAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {(set.technique_used?.trim() || set.technique) || "Best Fit"} · {set.memory_hooks.length} hooks ·{" "}
                        {set.timesReviewed > 0 ? `reviewed ${set.timesReviewed}×` : "not reviewed yet"}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
