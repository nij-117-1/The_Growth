// src/features/auth/components/auth-layout.tsx
/**
 * Shell for the signed-out pages: brand panel beside the form on desktop,
 * a slim brand bar above it on phones. One heading per page.
 */
import { ReactNode } from "react";
import { APP_NAME, APP_TAGLINE } from "@/lib/site";

interface AuthLayoutProps {
  children: ReactNode;
  heading: string;
  subheading: string;
}

export function AuthLayout({ children, heading, subheading }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background md:flex-row">
      <div
        className="hidden md:flex md:w-2/5 md:flex-col md:items-center md:justify-center md:gap-4 md:pr-10 md:pl-[max(2.5rem,env(safe-area-inset-left))] md:text-center"
        style={{ background: "var(--brand-gradient-vertical)" }}
      >
        <p className="text-4xl font-extrabold tracking-tight text-white lg:text-5xl">{APP_NAME}</p>
        <p className="max-w-sm text-base leading-relaxed text-white/90">{APP_TAGLINE}</p>
      </div>

      <div className="pt-[calc(1rem+env(safe-area-inset-top))] pr-[max(1.25rem,env(safe-area-inset-right))] pb-4 pl-[max(1.25rem,env(safe-area-inset-left))] md:hidden" style={{ background: "var(--brand-gradient)" }}>
        <p className="text-base font-bold tracking-tight text-white">{APP_NAME}</p>
      </div>

      <main className="flex flex-1 flex-col items-center pt-8 pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(2rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] md:justify-center md:pr-[max(2rem,env(safe-area-inset-right))] md:pl-8">
        <div className="w-full max-w-sm space-y-5">
          <header>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{heading}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{subheading}</p>
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}
