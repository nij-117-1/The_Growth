import { AreaShell } from "@/components/layout/area-shell";

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return <AreaShell areaId="tools">{children}</AreaShell>;
}
