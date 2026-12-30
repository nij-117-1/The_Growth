/** A hand-written warm-up for the start screen: shows the game without calling a model. */
import { Disclosure } from "@/features/practice/components/Disclosure";

export function RiddleExample() {
  return (
    <section aria-label="Example riddle" className="space-y-3 rounded-xl border border-dashed border-border p-4 sm:p-6">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Warm up · example, not AI-written</p>
      <p className="text-base leading-relaxed">
        I have keys but open no locks. I have space but no room. You can enter, but never go inside. What am I?
      </p>
      <Disclosure title="Show the answer">
        <p>
          <strong>A keyboard.</strong> The twist: every word has a second meaning. Look for that in your own riddles.
        </p>
      </Disclosure>
    </section>
  );
}
