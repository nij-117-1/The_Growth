import Link from "next/link";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

const TABS = [
  { href: "/work/career", label: "Job-ready board" },
  { href: "/work/career/cv", label: "My CV" },
  { href: "/work/career/choose", label: "Choose a skill" },
];

export function CareerShell({ here, title, intro, children }: { here: string; title: string; intro: string; children: React.ReactNode }) {
  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-5xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{intro}</p>
        </header>
        <nav aria-label="Career" className="flex flex-wrap gap-2">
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
      </div>
    </>
  );
}
