// src/features/navigation/components/Navbar.tsx
/**
 * Global navigation bar (Server Component).
 * Shows branding, theme toggle, and the user menu. Sticky, 4rem tall, with
 * the same purple-to-blue gradient as the auth pages.
 */
import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "@/features/identity/components/UserMenu";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { APP_NAME } from "@/lib/site";

export async function Navbar() {
  const identity = await validateIdentity();

  return (
    <header
      className="sticky top-0 z-50 h-16 w-full text-white shadow-lg"
      style={{ background: "linear-gradient(90deg, #5F1EBE 0%, #2874F0 67%, #0F5FDC 100%)" }}
    >
      <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6">
        <Link href="/dashboard" className="flex shrink-0 items-center gap-1.5 text-xl font-bold tracking-tight">
          <Image src="/logo.svg" alt="Logo" width={110} height={20} className="h-5 w-auto brightness-0 invert" priority />
          <span className="mx-2 text-white/20">|</span>
          <span className="font-bold text-white">{APP_NAME}</span>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <UserMenu identity={identity} />
        </div>
      </div>
    </header>
  );
}
