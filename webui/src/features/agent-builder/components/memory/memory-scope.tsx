"use client";

/** Whether an agent keeps one memory per skill or one for all of them. */

const CHOICES = [
  { everywhere: false, label: "Separate for each skill", help: "What it learns in one skill stays in that skill." },
  { everywhere: true, label: "One for all my skills", help: "The same notes everywhere. Notes already saved in other skills are kept but not used." },
];

export function MemoryScope({ name, everywhere, disabled, onChange }: { name: string; everywhere: boolean; disabled?: boolean; onChange: (everywhere: boolean) => void }) {
  return (
    <fieldset className="divide-y rounded-lg border" disabled={disabled}>
      <legend className="sr-only">Where memory is kept</legend>
      {CHOICES.map((choice) => (
        <label key={choice.label} className="flex min-h-11 cursor-pointer items-start gap-3 px-3 py-2 has-disabled:cursor-default has-disabled:opacity-60">
          <input type="radio" name={name} className="mt-1 size-4 accent-primary" checked={everywhere === choice.everywhere} onChange={() => onChange(choice.everywhere)} />
          <span className="min-w-0">
            <span className="block text-sm font-medium">{choice.label}</span>
            <span className="block text-xs text-muted-foreground">{choice.help}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
