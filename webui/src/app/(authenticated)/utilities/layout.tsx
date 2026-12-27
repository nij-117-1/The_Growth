import { AreaShell } from "@/components/layout/area-shell";

export default function UtilitiesLayout({ children }: { children: React.ReactNode }) {
  return <AreaShell areaId="utilities">{children}</AreaShell>;
}
