// src/features/menu-hubs/lib/hub-types.ts
/** What a menu hub shows: groups of apps. Icons are elements, so server pages can pass them to the client hub. */
import type { ReactNode } from "react";

export interface HubItem {
  id: string;
  title: string;
  description: string;
  href: string;
  /** Extra words people search for that the title and description may not contain. */
  keywords?: string;
  icon: ReactNode;
}

export interface HubGroup {
  id: string;
  label: string;
  items: HubItem[];
}
