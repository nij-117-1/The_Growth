/** Small pieces shared by the v2 skill page. */
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const CARD = "rounded-2xl border border-border bg-card p-4";
export const LINK =
  "inline-flex min-h-11 items-center rounded-md font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring lg:min-h-9";

/** The apps that save their work under a skill and subskill. Each link opens a new session there. */
export const practiceHref = (app: "mcq" | "theoretical", skillId: string, subskillId?: string) =>
  `/test-yourself/${app}?${new URLSearchParams({ skill: skillId, ...(subskillId ? { sub: subskillId } : {}), new: "1" })}`;

export function PracticeLinks({ skillId, subskillId, name, primary }: { skillId: string; subskillId?: string; name: string; primary?: boolean }) {
  return (
    <div className="flex shrink-0 flex-wrap gap-2">
      <Button asChild variant={primary ? "default" : "outline"} className="h-11 lg:h-9">
        {/* No prefetch: opening this address makes a session. */}
        <Link href={practiceHref("mcq", skillId, subskillId)} prefetch={false} aria-label={`MCQ practice for ${name}`}>MCQ</Link>
      </Button>
      <Button asChild variant="outline" className="h-11 lg:h-9">
        <Link href={practiceHref("theoretical", skillId, subskillId)} prefetch={false} aria-label={`Written practice for ${name}`}>Written</Link>
      </Button>
    </div>
  );
}
