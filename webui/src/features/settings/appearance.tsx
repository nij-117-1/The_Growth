"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";

const OPTIONS = [
  { value: "system", label: "Match device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const noop = () => () => {};

export function Appearance() {
  const { theme, setTheme } = useTheme();
  // The saved theme is only known in the browser.
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  return (
    <div role="group" aria-labelledby="appearance-heading" aria-describedby="appearance-note" className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 id="appearance-heading" className="mb-1 text-lg font-semibold">Appearance</h2>
      <p id="appearance-note" className="mb-3 text-sm text-muted-foreground">Saved in this browser. Match device follows your system setting.</p>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((option) => (
          <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm has-checked:border-primary has-checked:bg-primary/10">
            <input type="radio" name="theme" value={option.value} checked={mounted && theme === option.value} onChange={() => setTheme(option.value)} className="accent-primary" />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}
