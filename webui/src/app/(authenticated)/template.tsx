// src/app/(authenticated)/template.tsx
/**
 * Re-checks the account on every navigation between authenticated pages.
 * The (authenticated) layout runs once per visit to the group, and layouts are not
 * re-rendered on client-side navigation inside it. A template is re-rendered on each
 * navigation, so the forced password change (and sign-in check) applies to every page.
 */
import { requireAccountReady } from "@/features/identity/lib/auth-guard";

export default async function AuthenticatedTemplate({ children }: { children: React.ReactNode }) {
  await requireAccountReady();
  return <>{children}</>;
}
