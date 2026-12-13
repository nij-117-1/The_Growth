// src/features/navigation/components/MobileAreaMenu.tsx
/**
 * Drawer body shown when the search box is empty: the area links, then the
 * sidebar groups of the area the user is in (the sidebar itself is not
 * reachable on phones). Every row is at least 44px tall.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AREAS } from "@/config/navigation-areas";
import { cn } from "@/lib/utils";
import { isAreaCurrent, visibleAreaLinks } from "../lib/area-links";

const ROW =
  "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring";

function isHrefActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface MobileAreaMenuProps {
  isAdmin: boolean;
  onNavigate: () => void;
}

export function MobileAreaMenu({ isAdmin, onNavigate }: MobileAreaMenuProps) {
  const pathname = usePathname();
  const links = visibleAreaLinks(isAdmin);
  const currentArea = links.find((l) => l.areaId && isAreaCurrent(pathname, l));
  const area = currentArea?.areaId ? AREAS[currentArea.areaId] : null;

  return (
    <div className="space-y-4 px-2 pb-4">
      <nav aria-label="Areas" className="space-y-1">
        {links.map((link) => {
          const current = isAreaCurrent(pathname, link);
          return (
            <Link
              key={link.key}
              href={link.href}
              onClick={onNavigate}
              aria-current={current ? "page" : undefined}
              className={cn(
                ROW,
                current ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-accent/60"
              )}
            >
              <link.icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      {area && (
        <section aria-label={`${area.title} pages`} className="border-t border-border pt-3">
          <h2 className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            In {area.title}
          </h2>
          <Accordion
            type="multiple"
            defaultValue={area.groups
              .map((g, i) => ({ g, i }))
              .filter(({ g }) => !g.label || g.items.some((item) => isHrefActive(pathname, item.href)))
              .map(({ i }) => `g${i}`)}
          >
            {area.groups.map((group, index) => {
              const items = (
                <ul className="space-y-1">
                  {group.items.map((item) => (
                    <li key={`${item.href}-${item.label}`}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={isHrefActive(pathname, item.href) ? "page" : undefined}
                        className={cn(
                          ROW,
                          isHrefActive(pathname, item.href)
                            ? "bg-accent text-accent-foreground"
                            : "text-foreground hover:bg-accent/60"
                        )}
                      >
                        <item.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="min-w-0 truncate">{item.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              );
              if (!group.label) return <div key={index}>{items}</div>;
              return (
                <AccordionItem key={group.label} value={`g${index}`} className="border-b-0">
                  <AccordionTrigger className="min-h-11 px-3 py-2 text-sm hover:no-underline">
                    {group.label}
                  </AccordionTrigger>
                  <AccordionContent className="pb-1">{items}</AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </section>
      )}
    </div>
  );
}
