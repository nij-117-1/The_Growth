// src/features/navigation/components/NavLocationLabel.tsx
/**
 * "Area · Page" beside the logo, for screens too narrow to show the area links (below xl).
 * The navbar hides the app name while this is shown, so both lines fit in the bar.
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
    <span data-location className="block max-w-full truncate text-sm font-semibold leading-tight xl:hidden">
      {page ? `${areaName} · ${page}` : areaName}
    </span>
  );
}
