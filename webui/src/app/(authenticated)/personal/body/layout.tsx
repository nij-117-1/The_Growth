import { AreaShell } from "@/components/layout/area-shell";

/** These pages have no area of their own; their apps show the sidebar of their category. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AreaShell>{children}</AreaShell>;
}
