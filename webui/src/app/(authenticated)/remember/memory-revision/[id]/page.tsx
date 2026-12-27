import Link from "next/link";
import { Metadata } from "next";
import { BookMarked } from "lucide-react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { buttonVariants } from "@/components/ui/button";
import { getMemorySetAction, loadDueQueueAction } from "@/features/learning/memory-revision/actions/crud";
import { RevisionDetail } from "@/features/learning/memory-revision/components/RevisionDetail";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Memory Revision | Learning",
  description: "Revise a saved memory set and mark how well you remember it.",
};

interface RevisionPageProps {
  params: Promise<{ id: string }>;
}

export default async function MemoryRevisionDetailPage({ params }: RevisionPageProps) {
  const { id } = await params;
  const [{ set, asOf }, queue] = await Promise.all([getMemorySetAction(id), loadDueQueueAction()]);

  const header = (
    <header className="space-y-1">
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Spaced Revision</h1>
      <p className="max-w-2xl text-sm text-muted-foreground">Revise one saved set and mark how well you remember it.</p>
    </header>
  );

  if (!set) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <SetPageTitle title="Spaced Revision" />
        {header}
        <div className="flex flex-col items-center gap-2 rounded-lg border bg-card p-8 text-center">
          <BookMarked className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-semibold">Set not found</p>
          <p className="text-sm text-muted-foreground">It may have been deleted.</p>
          <Link href="/remember/memory-revision/sets" className={buttonVariants({ variant: "outline", className: "h-11 sm:h-11 md:h-9" })}>
            All saved sets
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <SetPageTitle title={set.title} />
      {header}
      {/* The key resets the client state when the learner moves to the next due set. */}
      <RevisionDetail key={set.id} initialSet={set} asOf={asOf} initialQueue={queue} />
    </>
  );
}
