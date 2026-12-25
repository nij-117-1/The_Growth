/** A radio button that looks like a chip: native keyboard behaviour, 44px tall. */
export function Chip({ name, label, checked, onChange }: { name: string; label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border bg-card px-3 text-sm hover:bg-accent has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      {label}
    </label>
  );
}
