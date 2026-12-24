// src/features/dashboard/components/HubGrid.tsx
/**
 * Area cards as compact whole-tile links: 2 per row from 320px, then as many
 * 13rem-minimum columns as fit, so a wide screen fills one row instead of leaving gaps.
 * Phones show icon, title, tagline and tool count; the description appears from md.
 */
import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import { hubPages, type HubConfig } from "../lib/hubs";

export function HubGrid({ hubs, pages }: { hubs: HubConfig[]; pages: { href: string }[] }) {
  return (
    <section aria-labelledby="hubs-heading">
      <h2 id="hubs-heading" className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <LayoutGrid className="size-5 text-muted-foreground" aria-hidden="true" />
        Explore areas
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] sm:gap-3 lg:gap-4">
        {hubs.map((hub) => {
          const count = hubPages(hub, pages).length;
          return (
            <li key={hub.key} className="min-w-0">
              <Link
                href={hub.href}
                className="group flex h-full min-h-28 flex-col gap-2 rounded-xl border border-border bg-card p-3 outline-none transition-all hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none sm:p-4"
              >
                <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-lg border", hub.accent)}>
                  <hub.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-base font-semibold group-hover:text-primary">{hub.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{hub.tagline}</span>
                  {count > 0 && (
                    <span className="block text-xs text-muted-foreground">
                      {count} {count === 1 ? "tool" : "tools"}
                    </span>
                  )}
                </span>
                <span className="hidden line-clamp-2 text-sm text-muted-foreground md:block">{hub.description}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
