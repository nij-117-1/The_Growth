import Link from "next/link";
import { HelpNow } from "./SafetyNote";

export function BackToFeel() {
  return (
    <div className="space-y-1">
    <nav aria-label="Back" className="text-sm">
      <Link href="/wellbeing/feel" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring">
        ← Feel
      </Link>
    </nav>
      <HelpNow />
    </div>
  );
}
