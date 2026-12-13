// src/app/(authenticated)/layout.tsx
/**
 * Authenticated layout. Every route in this group requires a valid identity
 * (validateIdentity redirects to /login otherwise) and shows the global Navbar.
 */
import { Navbar } from "@/features/navigation/components/Navbar";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

interface AuthenticatedLayoutProps {
  children: React.ReactNode;
}

export default async function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  await validateIdentity();

  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <Navbar />
      {children}
    </div>
  );
}
