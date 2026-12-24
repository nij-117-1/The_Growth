// src/features/practice/testing-portal/components/quiz/InlineCode.tsx
/**
 * Shows `backticked` parts of an option as code. An option sits inside a button,
 * where the block-level Markdown renderer cannot go.
 */
export function InlineCode({ text }: { text: string }) {
  return text.split(/`([^`]+)`/).map((part, index) =>
    index % 2 ? (
      <code key={index} className="rounded bg-muted px-1 font-mono text-[0.9em] [overflow-wrap:anywhere]">
        {part}
      </code>
    ) : (
      part
    )
  );
}
