// src/lib/apps.ts
/**
 * Registry of every subapp shown on the dashboard.
 * `npm run new:subapp -- <slug>` adds an entry automatically before the
 * `@subapps-registry-end` marker. Keep that marker in place.
 */

import { BookOpen, LayoutDashboard, type LucideIcon } from "lucide-react";

export interface AppDefinition {
  name: string;
  description: string;
  href: string;
  category: string;
  icon: LucideIcon;
  color: string;
  adminOnly?: boolean;
}

export const apps: AppDefinition[] = [
  {
    name: "Example App",
    description: "A reference subapp showing the sidebar layout, page header, and cards.",
    href: "/example",
    category: "Examples",
    icon: LayoutDashboard,
    color: "text-violet-500",
  },
  {
    name: "Margin",
    description: "Read and annotate PDFs on any device.",
    href: "/learn/reader",
    category: "Productivity",
    icon: BookOpen,
    color: "text-amber-500",
  },
  // @subapps-registry-end
];
