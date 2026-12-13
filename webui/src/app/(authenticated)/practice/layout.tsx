import { AreaShell } from "@/components/layout/area-shell";

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return <AreaShell areaId="practice">{children}</AreaShell>;
}
