"use client";
// New note: the capture box on its own page, for bookmarks. Saving returns to the list.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { QuickCapture } from "./QuickCapture";

export function NewNotePage({ owner }: { owner: string }) {
  const router = useRouter();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 sm:gap-6">
      <Link href="/tools/brain-dump" className={buttonVariants({ variant: "ghost", className: "h-11 self-start sm:h-8" })}>
        <ArrowLeft />
        Notes
      </Link>
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight max-sm:sr-only sm:text-2xl">New note</h1>
        <p className="text-sm text-muted-foreground">Write it down now, sort it out later. Add #tags to group ideas.</p>
      </header>
      <QuickCapture owner={owner} autoFocus onSaved={() => router.push("/tools/brain-dump")} />
    </div>
  );
}
