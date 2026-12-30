# Subapp Sidebar Design

> **Current behaviour:** see `src/features/navigation/README.md`. Sidebars no longer need scoped CSS to sit below the navbar, and they share one saved open or collapsed choice. Where the examples below differ, the README and `npm run new:subapp` are right.

This document describes the standard sidebar architecture used across all subapps in the application. Every feature page under `(authenticated)/` follows this pattern for consistent navigation and layout.

---

## 1. Architecture Overview

The layout hierarchy is three layers deep:

```
Root Layout (src/app/layout.tsx)
  └── Font setup, ThemeProvider, Toaster

  Authenticated Layout (src/app/(authenticated)/layout.tsx)
    ├── Auth guard (validateIdentity)
    ├── Navbar (sticky gradient header, 4rem height)
    └── {children}

      Subapp Layout (src/app/(authenticated)/<name>/layout.tsx)
        └── Layout Client (features/<name>/components/<name>-layout-client.tsx)
              ├── Scoped CSS (offset sidebar below navbar)
              ├── SidebarProvider
              │     ├── Sidebar (<Name>Sidebar component)
              │     └── SidebarInset (page content)
```

The `(authenticated)/layout.tsx` handles auth and renders the global `Navbar`. Each subapp only needs to provide its own sidebar and content wrapper.

---

## 2. Core Components

The sidebar system is built on shadcn/ui primitives from `src/components/ui/sidebar.tsx`:

| Component | Purpose |
|---|---|
| `SidebarProvider` | Context provider managing open/collapsed state, cookie persistence, mobile detection, Ctrl+B shortcut |
| `Sidebar` | Main sidebar container. Props: `collapsible` (`"icon"` / `"offcanvas"` / `"none"`), `variant` (`"sidebar"` / `"floating"` / `"inset"`), `side` (`"left"` / `"right"`) |
| `SidebarContent` | Scrollable content area inside the sidebar |
| `SidebarGroup` | Groups nav items together |
| `SidebarGroupLabel` | Label displayed above a group |
| `SidebarMenu` | Nav list container |
| `SidebarMenuItem` | Individual nav item wrapper |
| `SidebarMenuButton` | Clickable button/link. Props: `asChild`, `isActive`, `tooltip`, `variant`, `size` |
| `SidebarInset` | Main content area (`<main>` wrapper) |

---

## 3. Standard Sidebar Pattern

This is the canonical pattern used by 12+ subapps (workspace, ai-gateway, aiops, mcp, model-trainer, nat, bcm, admin, agent-manager, object-detection, multilingual-rag).

### 3.1 File Locations

For a feature named `<name>`:

```
src/
├── features/<name>/components/
│   ├── <Name>Sidebar.tsx          # Sidebar navigation component
│   └── <name>-layout-client.tsx   # Client layout wrapper
└── app/(authenticated)/<name>/
    ├── layout.tsx                  # Server layout (imports layout client)
    └── page.tsx                    # Page entry point
```

### 3.2 Sidebar Component (`<Name>Sidebar.tsx`)

```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconA, IconB, IconC } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';

const navItems = [
  { title: 'Overview', url: '/feature', icon: IconA },
  { title: 'Settings', url: '/feature/settings', icon: IconB },
  { title: 'Reports', url: '/feature/reports', icon: IconC },
];

export function FeatureSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Feature Name</SidebarGroupLabel>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.url}
                  tooltip={item.title}
                >
                  <Link href={item.url}>
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
```

### 3.3 Layout Client Wrapper (`<name>-layout-client.tsx`)

```tsx
'use client';

import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { FeatureSidebar } from './<Name>Sidebar';

export function FeatureLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <style>{`
        .feature-sidebar-shell [data-slot="sidebar-container"] {
          top: 4rem !important;
          height: calc(100svh - 4rem) !important;
        }
      `}</style>
      <div className="feature-sidebar-shell flex-1 flex">
        <SidebarProvider defaultOpen={true}>
          <FeatureSidebar />
          <SidebarInset className="px-6 py-8 md:px-8 lg:px-12">
            {children}
          </SidebarInset>
        </SidebarProvider>
      </div>
    </>
  );
}
```

**Key detail:** The scoped CSS (`<style>` tag) offsets the sidebar container below the 4rem (64px) sticky navbar. The CSS class name is unique per subapp to avoid collisions.

### 3.4 Server Layout (`layout.tsx`)

```tsx
import { FeatureLayoutClient } from '@/features/<name>/components/<name>-layout-client';

export default function FeatureLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <FeatureLayoutClient>{children}</FeatureLayoutClient>;
}
```

This is a thin server component that simply wires the client layout. Auth is already handled by the parent `(authenticated)/layout.tsx`.

---

## 4. Active State Matching

Two patterns are used depending on the URL structure:

**Exact match** — When URLs are distinct paths:
```tsx
isActive={pathname === item.url}
```
Used by: workspace (`/workspace` vs `/workspace?type=jupyter`)

**Prefix match** — When child routes exist under a nav item:
```tsx
isActive={pathname === item.url || pathname.startsWith(item.url + '/')}
```
Used by: ai-gateway, admin, and most subapps with nested pages.

---

## 5. Sidebar Variants

### Collapse Modes (`collapsible`)

| Mode | Behavior |
|---|---|
| `"icon"` | Collapses to icon-only rail (3rem). Tooltip shows label on hover. **Default for all subapps.** |
| `"offcanvas"` | Sidebar slides completely off-screen when collapsed |
| `"none"` | Sidebar is always visible, no collapse toggle |

### Visual Variants (`variant`)

| Variant | Behavior |
|---|---|
| `"sidebar"` | Standard sidebar flush against content |
| `"floating"` | Sidebar floats with margin/gap from content |
| `"inset"` | Sidebar is inset within the content area |

Most subapps use the defaults: `collapsible="icon"` and `variant="sidebar"`.

---

## 6. Responsive Behavior

| Breakpoint | Sidebar Behavior |
|---|---|
| Desktop (>1024px) | Full sidebar visible or icon-collapsed rail. User can toggle with Ctrl+B or `SidebarTrigger`. |
| Tablet (640-1024px) | Collapses to icon rail by default. Expands on hover or toggle. |
| Mobile (<640px) | Hidden by default. Opens as a slide-over sheet via `SidebarTrigger`. |

The `SidebarProvider` automatically detects mobile via the `useIsMobile()` hook and switches to sheet-based rendering.

---

## 7. Complete File Structure

```
src/app/(authenticated)/<name>/
├── layout.tsx                          # Server layout (thin wrapper)
└── page.tsx                            # Page entry point

src/features/<name>/components/
├── <Name>Sidebar.tsx                   # Sidebar navigation
└── <name>-layout-client.tsx            # Client layout with CSS offset
```

---

## 8. Subapps Using This Pattern

| Subapp | Route | Sidebar Component | Layout Client |
|---|---|---|---|
| Workspace | `/workspace` | `workspace-sidebar.tsx` | `workspace-layout-client.tsx` |
| AI Gateway | `/ai-gateway` | `gateway-sidebar.tsx` | `gateway-layout-client.tsx` |
| AIOps | `/aiops` | `aiops-sidebar.tsx` | `aiops-layout-client.tsx` |
| MCP Portal | `/mcp` | `McpPortalSidebar.tsx` | `McpPortalLayoutClient.tsx` |
| Model Trainer | `/model-trainer` | `model-trainer-sidebar.tsx` | `model-trainer-layout-client.tsx` |
| NAT | `/nat` | `nat-sidebar.tsx` | `nat-layout-client.tsx` |
| BCM | `/bcm` | `bcm-sidebar.tsx` | `bcm-layout-client.tsx` |
| Admin | `/admin` | `AdminSidebar.tsx` | *(inline in layout.tsx)* |
| Agent Manager | `/agent_manager` | `AgentManagerSidebar.tsx` | *(inline in layout.tsx)* |
| Object Detection | `/object-detection` | `ObjectDetectionSidebar.tsx` | *(inline in layout.tsx)* |
| Multilingual RAG | `/multilingual-rag` | `MultilingualRagSidebar.tsx` | *(inline in layout.tsx)* |

**Note:** Some subapps (admin, agent-manager, object-detection, multilingual-rag) skip the layout-client wrapper and put `SidebarProvider` directly in `layout.tsx`. This works but means no scoped CSS offset — the sidebar starts at the top of the viewport. The layout-client pattern is preferred for new subapps because it properly accounts for the navbar height.

---

## Where to change the UI (single places)

Change these files, and the whole app follows. Do not edit each page.

| What you want to change | Edit this one place |
| --- | --- |
| Colours (light and dark), radius, shadows | `src/app/globals.css` (`:root` and `.dark`) |
| Brand gradient (navbar, login) | `--brand-gradient` / `--brand-gradient-vertical` in `src/app/globals.css` |
| Navbar height | `--navbar-height` in `src/app/globals.css` |
| Area names, icons, and sidebar links | `src/config/navigation-areas.ts` |
| Sidebar look and behaviour | `src/components/layout/area-shell.tsx` (uses `src/components/ui/sidebar.tsx`) |
| Page padding and width | `src/app/(authenticated)/layout.tsx` (`<main>`) |
| Page titles and descriptions | `PageHeader` in `src/features/common/components/page-header.tsx` |
| Top-level pages (dashboard hubs, search, page tree) | `data/db.json` |
| Buttons, inputs, cards, dialogs | `src/components/ui/*` (shadcn, do not fork per feature) |

### Rules

1. Use theme tokens (`bg-card`, `text-muted-foreground`, `border-border`, `bg-primary`), not hex colours or inline `style` colours.
2. Do not add a sidebar to an area by hand. Add a group to `AREAS` in `navigation-areas.ts`.
3. Do not add page padding inside a feature page. The authenticated layout already pads the page.
4. Use shadcn components from `src/components/ui` before writing a custom control.

---

## Tool hub header (tabbed pages)

For a page that groups related tools as tabs. Built into `ToolTabsHub` (`src/features/learning/components/ToolTabsHub.tsx`). So far only Learning Tasks (`/learn/tasks`) uses it. The other hubs keep the older full-width tab bar.

### Look

- One header: the page title and the active tab's description on the left, a compact switcher with an icon per tab on the right, and a bottom border.
- The selected tab has a card background and a primary-coloured border and icon.
- The header and the tab content share one width (`max-w-5xl`).
- Phones: the switcher fills the width with equal buttons, above the description. The title is for screen readers only, because the navbar already names the page.
- The header is not sticky, so it does not cover a pinned toolbar in the content.

### How to use it

1. Pass `title` to `ToolTabsHub`. This turns the style on.
2. Give each tab an `icon` (from `lucide-react`) and a one-sentence `description`.
3. Remove the title, description, outer width and padding from each tab's content. A page built on `ExplainerPageShell` passes `hideHeading`.

It is meant for two or three tabs with short labels. The phone layout has no sideways scrolling, so check it before using more.

Example: `src/features/learning/learning-tasks/components/TasksHubPage.tsx`.
