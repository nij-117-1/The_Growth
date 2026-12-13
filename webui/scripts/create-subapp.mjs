// scripts/create-subapp.mjs
/**
 * Scaffolds a new subapp that follows the sidebar pattern in the starter.
 * It creates the route folder, feature folder, sidebar, and client layout, then
 * registers the app on the dashboard in src/lib/apps.ts.
 *
 * Usage:  npm run new:subapp -- <slug> ["Title"] [--admin]
 * Example: npm run new:subapp -- inventory "Inventory Manager"
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const adminOnly = args.includes('--admin');
const [slug, ...titleParts] = args.filter((arg) => arg !== '--admin');

const RESERVED = ['api', 'login', 'dashboard', 'example', 'app', 'lib', 'features', 'components'];

function fail(message) {
  console.error(`\u2716 ${message}`);
  process.exit(1);
}

if (!slug) fail('Missing slug. Usage: npm run new:subapp -- <slug> ["Title"] [--admin]');
if (!/^[a-z][a-z0-9-]*$/.test(slug)) fail(`Invalid slug "${slug}". Use lowercase letters, digits, and hyphens.`);
if (RESERVED.includes(slug)) fail(`"${slug}" is reserved. Choose another slug.`);

const title = titleParts.length
  ? titleParts.join(' ')
  : slug.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');
const pascal = slug.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join('');

const routeDir = path.join(root, 'src/app/(authenticated)', slug);
const featureDir = path.join(root, 'src/features', slug, 'components');
const appsPath = path.join(root, 'src/lib/apps.ts');
const registryMarker = '  // @subapps-registry-end';

if (existsSync(routeDir) || existsSync(featureDir)) fail(`A subapp named "${slug}" already exists.`);

const registrySource = readFileSync(appsPath, 'utf8');
if (!registrySource.includes(registryMarker)) fail(`Registry marker missing in src/lib/apps.ts (${registryMarker}).`);
if (registrySource.includes(`href: "/${slug}"`)) fail(`A dashboard entry for "/${slug}" already exists.`);

const fill = (template) =>
  template
    .replaceAll('__SLUG__', slug)
    .replaceAll('__PASCAL__', pascal)
    .replaceAll('__TITLE__', title);

const files = {
  [`src/app/(authenticated)/${slug}/layout.tsx`]: fill(`// src/app/(authenticated)/__SLUG__/layout.tsx
/**
 * Server layout for the __TITLE__ subapp. Auth is handled by the parent
 * (authenticated) layout, so this only mounts the client sidebar shell.
 */
import { __PASCAL__LayoutClient } from "@/features/__SLUG__/components/__SLUG__-layout-client";

export default function __PASCAL__Layout({ children }: { children: React.ReactNode }) {
  return <__PASCAL__LayoutClient>{children}</__PASCAL__LayoutClient>;
}
`),

  [`src/app/(authenticated)/${slug}/page.tsx`]: fill(`// src/app/(authenticated)/__SLUG__/page.tsx
/**
 * __TITLE__ overview page. Replace the placeholder card with your content.
 */
import { Boxes } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function __PASCAL__Page() {
  return (
    <div className="space-y-6">
      <PageHeader icon={Boxes} title="__TITLE__" description="Describe what this page is for." />

      <Card>
        <CardHeader>
          <CardTitle>Getting started</CardTitle>
          <CardDescription>Edit src/app/(authenticated)/__SLUG__/page.tsx to build this page.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Add your content here.</p>
        </CardContent>
      </Card>
    </div>
  );
}
`),

  [`src/app/(authenticated)/${slug}/settings/page.tsx`]: fill(`// src/app/(authenticated)/__SLUG__/settings/page.tsx
/**
 * __TITLE__ settings page. Add the controls this subapp needs.
 */
import { Settings } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function __PASCAL__SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader icon={Settings} title="Settings" description="Configure the __TITLE__ subapp." />

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>Settings placeholder.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Add your settings here.</p>
        </CardContent>
      </Card>
    </div>
  );
}
`),

  [`src/features/${slug}/components/${pascal}Sidebar.tsx`]: fill(`// src/features/__SLUG__/components/__PASCAL__Sidebar.tsx
/**
 * Sidebar navigation for the __TITLE__ subapp. Add or remove entries in navItems
 * to change the menu. Active routes are matched by prefix.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, LayoutDashboard, Settings } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const navItems = [
  { title: "Overview", url: "/__SLUG__", icon: LayoutDashboard },
  { title: "Settings", url: "/__SLUG__/settings", icon: Settings },
];

export function __PASCAL__Sidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link href="/__SLUG__" className="flex items-center gap-2 px-2 py-1.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <LayoutDashboard className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block text-sm font-semibold leading-tight">__TITLE__</span>
            <span className="block text-xs text-muted-foreground">Subapp</span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = pathname === item.url || pathname.startsWith(\`\${item.url}/\`);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
                      <Link href={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Back to applications">
              <Link href="/dashboard">
                <ArrowLeft />
                <span>Back to applications</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
`),

  [`src/features/${slug}/components/${slug}-layout-client.tsx`]: fill(`// src/features/__SLUG__/components/__SLUG__-layout-client.tsx
/**
 * Client layout for the __TITLE__ subapp. Provides the sidebar context and
 * offsets the sidebar below the 4rem navbar with scoped CSS.
 */
"use client";

import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { __PASCAL__Sidebar } from "./__PASCAL__Sidebar";

export function __PASCAL__LayoutClient({ children }: { children: ReactNode }) {
  return (
    <>
      <style>{\`
        .__SLUG__-sidebar-shell [data-slot="sidebar-container"] {
          top: 4rem !important;
          height: calc(100svh - 4rem) !important;
        }
      \`}</style>
      <div className="__SLUG__-sidebar-shell flex flex-1">
        <SidebarProvider defaultOpen>
          <__PASCAL__Sidebar />
          <SidebarInset className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">{children}</SidebarInset>
        </SidebarProvider>
      </div>
    </>
  );
}
`),
};

for (const relativePath of Object.keys(files)) {
  mkdirSync(path.dirname(path.join(root, relativePath)), { recursive: true });
  writeFileSync(path.join(root, relativePath), files[relativePath]);
}

let updatedRegistry = registrySource.replace(/import \{([^}]*)\} from "lucide-react";/, (match, names) => {
  const list = names.split(',').map((name) => name.trim()).filter(Boolean);
  if (list.includes('Boxes')) return match;
  return `import { ${[...list, 'Boxes'].join(', ')} } from "lucide-react";`;
});

const entry = `  {
    name: "${title}",
    description: "Describe what ${title} does for your team.",
    href: "/${slug}",
    category: "General",
    icon: Boxes,
    color: "text-emerald-500",${adminOnly ? '\n    adminOnly: true,' : ''}
  },
`;
updatedRegistry = updatedRegistry.replace(registryMarker, `${entry}${registryMarker}`);
writeFileSync(appsPath, updatedRegistry);

console.log(`\u2714 Created subapp "${title}" at /${slug}`);
for (const relativePath of Object.keys(files)) console.log(`   + ${relativePath}`);
console.log('   ~ src/lib/apps.ts (dashboard entry added)');
console.log('\nNext: edit the page files, change the icon and description in src/lib/apps.ts, then run npm run dev.');
