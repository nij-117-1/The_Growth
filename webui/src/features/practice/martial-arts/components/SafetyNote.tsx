/** Permanent safety and scope lines. */
import Link from "next/link";

export function SafetyNote() {
  return (
    <div role="note" className="rounded-lg border border-border bg-muted px-3 py-2 text-sm">
      <p>
        This teaches boxing movement. It does not prepare you to defend yourself: for that, and for any sparring, join an in-person class. This app
        cannot see you train.
      </p>
      <p>Clear your space, warm up, and stop if it hurts. With a heart condition, high blood pressure, pregnancy or a recent injury, ask a doctor first.</p>
      <Link href="/skills/self-defence" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 sm:min-h-8">
        Staying safe and finding a class
      </Link>
    </div>
  );
}
