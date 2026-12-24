// src/features/navigation/components/MobileAreaMenu.tsx
/**
 * Drawer body shown when the search box is empty: a compact grid of areas, the pages of the
 * area the user is in (its sidebar is not reachable on phones), recent pages and settings.
 * Every row is at least 44px tall.
 */
"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { History } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { isAreaCurrent, visibleAreaLinks } from "../lib/area-links";
import { activeHref, areaGroups, SETTINGS_GROUPS } from "../lib/nav-index";
import { readRecentRoutes } from "../lib/recent-routes";

const ROW =
  "flex min-h-11 items-center gap-3 rounded-md border-l-2 border-transparent px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring";
const CURRENT = "border-primary bg-accent font-semibold text-accent-foreground";
const HEADING = "px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground";

function Row({
  href,
  label,
  icon: Icon,
  current,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  current: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={current ? "page" : undefined}
      className={cn(ROW, current ? CURRENT : "text-foreground hover:bg-accent/60")}
    >
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 truncate">{label}</span>
    </Link>
  );
}

function Section({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className={cn("border-t border-border pt-3", className)}>
      <h2 className={HEADING}>{title}</h2>
      {children}
    </section>
  );
}

interface MobileAreaMenuProps {
  isAdmin: boolean;
  onNavigate: () => void;
}

export function MobileAreaMenu({ isAdmin, onNavigate }: MobileAreaMenuProps) {
  const pathname = usePathname();
  const links = visibleAreaLinks(isAdmin);
  const area = links.find((link) => isAreaCurrent(pathname, link));
  const groups = areaGroups(area, isAdmin);
  const settings = SETTINGS_GROUPS[0].items;
  const current = activeHref(
    pathname,
    [...groups.flatMap((group) => group.items), ...settings].map((item) => item.href)
  );
  // Read once: the drawer body mounts each time it opens, always on the client.
  const [recent] = useState(() => readRecentRoutes().filter((route) => route.href !== pathname).slice(0, 3));

  // Phones list this area's pages first, so they start above the fold.
  const [phone] = useState(() => window.matchMedia("(max-width: 767px)").matches);

  const areaNav = (
    <nav aria-label="Areas" className="grid grid-cols-2 gap-1">
      {links.map((link) => (
        <Row
          key={link.key}
          href={link.href}
          label={link.label}
          icon={link.icon}
          current={link === area}
          onNavigate={onNavigate}
        />
      ))}
    </nav>
  );

  return (
    <div className="space-y-4 px-2 pb-4">
      {!phone && areaNav}

      {area && groups.length > 0 && (
        <Section title={`In ${area.label}`} className={phone ? "border-t-0 pt-0" : undefined}>
          <Accordion
            type="multiple"
            defaultValue={groups
              .map((group, i) => (!group.label || group.items.some((item) => item.href === current) ? `g${i}` : null))
              .filter((value): value is string => value !== null)}
          >
            {groups.map((group, i) => {
              const items = (
                <ul className="space-y-1">
                  {group.items.map((item) => (
                    <li key={`${item.href}-${item.label}`}>
                      <Row {...item} current={item.href === current} onNavigate={onNavigate} />
                    </li>
                  ))}
                </ul>
              );
              if (!group.label) return <div key={i}>{items}</div>;
              return (
                <AccordionItem key={group.label} value={`g${i}`} className="border-b-0">
                  <AccordionTrigger className="min-h-11 px-3 py-2 text-sm hover:no-underline">{group.label}</AccordionTrigger>
                  <AccordionContent className="pb-1 [&_a]:no-underline">{items}</AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </Section>
      )}

      {phone && (
        <Section title="Areas" className={area && groups.length > 0 ? undefined : "border-t-0 pt-0"}>
          {areaNav}
        </Section>
      )}

      {recent.length > 0 && (
        <Section title="Recent">
          <ul className="space-y-1">
            {recent.map((route) => (
              <li key={route.href}>
                <Row href={route.href} label={route.title} icon={History} current={false} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Settings">
        <ul className="space-y-1">
          {settings.map((item) => (
            <li key={item.href}>
              <Row {...item} current={item.href === current} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
