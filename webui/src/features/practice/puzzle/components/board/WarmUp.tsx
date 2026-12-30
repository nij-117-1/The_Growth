/** A hand-written example shown before the first puzzle. No AI, nothing saved. */
import { Disclosure } from "@/features/practice/components/Disclosure";

export function WarmUp() {
  return (
    <section aria-labelledby="warm_up_title" className="space-y-2 rounded-xl border border-dashed border-border p-4">
      <h2 id="warm_up_title" className="text-sm font-semibold">
        Never tried one? Warm up with this <span className="font-normal text-muted-foreground">(written by us, not AI)</span>
      </h2>
      <p className="max-w-[65ch]">Mina is older than Tom. Raj is younger than Tom. Lea is older than Mina. Who is the second oldest?</p>
      <Disclosure title="Check your answer">
        <p>
          <strong>Mina.</strong> From oldest to youngest: Lea, Mina, Tom, Raj. The trick is to order everyone before answering.
        </p>
      </Disclosure>
    </section>
  );
}
