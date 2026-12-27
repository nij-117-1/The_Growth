// src/features/navigation/components/NavLocationLabel.tsx
/**
 * "Area · Page" under the brand, for screens too narrow to show the area links (below xl).
 */
"use client";

import { usePathname } from "next/navigation";
import { locatePage } from "../lib/category-nav";

export function NavLocationLabel() {
  const pathname = usePathname();
  const { area, item } = locatePage(pathname, true);
  const areaName = area?.label ?? (pathname.startsWith("/settings") ? "Settings" : null);
  if (!areaName) return null;
  const page = item && item.label !== areaName ? item.label : null;

  return (
    <span className="block truncate text-xs leading-tight text-muted-foreground xl:hidden">
      {page ? `${areaName} · ${page}` : areaName}
    </span>
  );
}
