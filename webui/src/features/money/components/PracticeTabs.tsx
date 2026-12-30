import Link from "next/link";

/**
 * The money tabs. The list is copied from MoneyShell, which the other money pages share.
 * Keep the two lists in step when a money tab is added or renamed.
 */
const TABS = [
  { href: "/personal/money-first-step", label: "Start" },
  { href: "/money/practice", label: "Practice month" },
  { href: "/personal/calculators", label: "Calculators" },
  { href: "/personal/budget", label: "My budget" },
];

export function PracticeTabs() {
  return (
    <nav aria-label="Money" className="flex flex-wrap gap-2">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.href === "/money/practice" ? "page" : undefined}
          className="flex min-h-11 items-center rounded-lg border px-3 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:border-primary aria-[current=page]:font-semibold"
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
