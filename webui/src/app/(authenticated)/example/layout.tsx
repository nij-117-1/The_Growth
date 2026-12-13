// src/app/(authenticated)/example/layout.tsx
/**
 * Server layout for the Example subapp. Auth is handled by the parent
 * (authenticated) layout, so this only mounts the client sidebar shell.
 */
import { ExampleLayoutClient } from "@/features/example/components/example-layout-client";

export default function ExampleLayout({ children }: { children: React.ReactNode }) {
  return <ExampleLayoutClient>{children}</ExampleLayoutClient>;
}
