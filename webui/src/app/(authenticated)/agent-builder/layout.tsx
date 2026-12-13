// src/app/(authenticated)/agent-builder/layout.tsx
/**
 * Server layout for the Agent Builder subapp. Auth is handled by the parent
 * (authenticated) layout, so this only mounts the client sidebar shell.
 */
import { AgentBuilderLayoutClient } from "@/features/agent-builder/components/agent-builder-layout-client";

export default function AgentBuilderLayout({ children }: { children: React.ReactNode }) {
  return <AgentBuilderLayoutClient>{children}</AgentBuilderLayoutClient>;
}
