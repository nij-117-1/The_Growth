// src/components/layout/sidebar-brand.tsx
/**
 * Header shared by every sidebar in the app: an icon tile, the title (and an optional
 * subtitle), and the collapse control. In icon-only mode the tile and the control stack
 * in one column, so the control stays reachable.
 */
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { SidebarHeader, SidebarTrigger } from "@/components/ui/sidebar";

interface SidebarBrandProps {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  /** When set, the brand links here. */
  href?: string;
  /** Accessible name for the brand link. Defaults to the title. */
  linkLabel?: string;
}

export function SidebarBrand({ title, subtitle, icon: Icon, href, linkLabel }: SidebarBrandProps) {
  const brand = (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 group-data-[collapsible=icon]:hidden">
        <span className="block truncate text-sm font-semibold leading-tight">{title}</span>
        {subtitle && <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>}
      </span>
    </>
  );

  const baseClass = "flex min-w-0 flex-1 items-center gap-2 rounded-md group-data-[collapsible=icon]:flex-none pointer-coarse:min-h-11";
  const linkClass = `${baseClass} outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring`;

  return (
    <SidebarHeader>
      <div className="flex items-center gap-2 px-2 py-1.5 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1 group-data-[collapsible=icon]:px-0 max-md:pr-12">
        {href ? (
          <Link href={href} aria-label={linkLabel ?? title} className={linkClass}>
            {brand}
          </Link>
        ) : (
          <div className={baseClass}>{brand}</div>
        )}
        <SidebarTrigger aria-label="Collapse or expand sidebar" className="shrink-0 max-md:hidden" />
      </div>
    </SidebarHeader>
  );
}
