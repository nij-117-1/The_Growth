import { AreaShell } from "@/components/layout/area-shell";

export default function LearningLayout({ children }: { children: React.ReactNode }) {
  return <AreaShell areaId="learning">{children}</AreaShell>;
}
