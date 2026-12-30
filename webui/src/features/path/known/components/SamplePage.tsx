/** A made-up one-page profile, shown before a path exists so people can see what they will end up with. Not anyone's real work. */
import { MarkdownContent } from "@/components/ui/markdown-content";
import { toProfileMarkdown } from "../lib/known";
import type { Entry } from "../types";

const shared = { pathId: "sample", createdAt: "2026-01-01T00:00:00.000Z", ideaId: "" };

const SAMPLE_ENTRIES: Entry[] = [
  {
    ...shared,
    id: "sample-1",
    type: "talk",
    title: "Showed my fractions method at the parents’ evening",
    date: "2026-03-12",
    link: "",
    note: "Ten minutes, three handouts and questions from six parents.",
  },
  {
    ...shared,
    id: "sample-2",
    type: "project",
    title: "Ran an eight-week puzzle club for Year 9",
    date: "2026-01-20",
    link: "",
    note: "Students kept coming back and asked for harder puzzles.",
  },
  {
    ...shared,
    id: "sample-3",
    type: "competition",
    title: "Entered the county maths challenge",
    date: "2025-11-04",
    link: "https://example.org/maths-challenge",
    note: "",
  },
];

const SAMPLE_MARKDOWN = toProfileMarkdown({
  name: "Sam Example",
  about: "I teach maths to Year 9 and run a Saturday club. I like making hard ideas simple.",
  field: "Teaching",
  entries: SAMPLE_ENTRIES,
});

export function SamplePage() {
  return (
    <section aria-labelledby="known-sample" className="space-y-2 rounded-xl border bg-card p-4">
      <h2 id="known-sample" className="font-semibold">This is what you will end up with</h2>
      <p className="text-muted-foreground">
        An example made up for this page. It is not anyone’s real work. Yours is built from the work you add.
      </p>
      <div className="max-h-[60dvh] overflow-y-auto rounded-lg border bg-background p-3" tabIndex={0} role="region" aria-label="Example profile">
        <MarkdownContent content={SAMPLE_MARKDOWN} layout="prose" size="compact" enableMath={false} listen={false} />
      </div>
    </section>
  );
}
