// src/app/(authenticated)/agent-builder/page.tsx
import { redirect } from "next/navigation";

export default function AgentBuilderPage() {
  redirect("/agent-builder/setup");
}
