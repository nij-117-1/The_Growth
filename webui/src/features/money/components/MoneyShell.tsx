import Link from "next/link";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MONEY_NOTE } from "../lib/topics";

const TABS = [
  { href: "/personal/money-first-step", label: "Start" },
  { href: "/money/practice", label: "Practice month" },
  { href: "/personal/calculators", label: "Calculators" },
  { href: "/personal/budget", label: "My budget" },
];

export function MoneyShell({ here, title, intro, children }: { here: string; title: string; intro: string; children: React.ReactNode }) {
  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{intro}</p>
        </header>
        <nav aria-label="Money" className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={tab.href === here ? "page" : undefined}
              className="flex min-h-11 items-center rounded-lg border px-3 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:border-primary aria-[current=page]:font-semibold"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
        {children}
        <p className="text-xs text-muted-foreground">{MONEY_NOTE}</p>
      </div>
    </>
  );
}
