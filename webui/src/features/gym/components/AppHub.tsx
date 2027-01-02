// src/features/gym/components/AppHub.tsx
/** An app's page: its exercises as cards, grouped. Apps with extra tools pass them as `extras`. */
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { APP_INFO, exercisesFor } from "../catalog";
import type { GymApp } from "../types";

export interface HubLink {
  title: string;
  blurb: string;
  href: string;
  group?: string;
  minutes?: number;
}

function Card({ item }: { item: HubLink }) {
  return (
    <li className="min-w-0">
      <Link
        href={item.href}
        className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex items-center justify-between gap-2 font-semibold">
          {item.title}
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </span>
        <span className="text-sm text-muted-foreground">{item.blurb}</span>
        {item.minutes ? (
          <span className="mt-auto flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3" aria-hidden="true" /> about {item.minutes} min
          </span>
        ) : null}
      </Link>
    </li>
  );
}

/** showTitle: false when a frame above the hub already shows the title and info (docs/v3.2 design_standard.md, section 6). */
export function AppHub({ app, extras = [], showTitle = true, children }: { app: GymApp; extras?: HubLink[]; showTitle?: boolean; children?: React.ReactNode }) {
  const info = APP_INFO[app];
  const items: HubLink[] = [
    ...exercisesFor(app).map((e) => ({ title: e.title, blurb: e.blurb, href: `/gym/x/${e.id}`, group: e.group, minutes: e.minutes })),
    ...extras,
  ];
  const groups = [...new Set(items.map((item) => item.group ?? ""))];
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {showTitle && (
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{info.title}</h1>
          <p className="text-sm text-muted-foreground">{info.tagline}</p>
        </header>
      )}
      {children}
      {groups.map((group) => (
        <section key={group} className="space-y-3">
          {group && <h2 className="text-lg font-semibold">{group}</h2>}
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.filter((item) => (item.group ?? "") === group).map((item) => (
              <Card key={item.href} item={item} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
