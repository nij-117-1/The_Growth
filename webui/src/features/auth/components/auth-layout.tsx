// src/features/auth/components/auth-layout.tsx
/**
 * Shell for the signed-out pages: brand panel beside the form on desktop,
 * a slim brand bar above it on phones. One heading per page.
 */
import { ReactNode } from "react";
import Image from "next/image";
import { APP_NAME, APP_TAGLINE } from "@/lib/site";

interface AuthLayoutProps {
  children: ReactNode;
  heading: string;
  subheading: string;
}

export function AuthLayout({ children, heading, subheading }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background md:flex-row">
      <div className="hidden bg-brand-gradient text-primary-foreground md:flex md:w-2/5 md:flex-col md:items-center md:justify-center md:gap-4 md:pr-10 md:pl-[max(2.5rem,env(safe-area-inset-left))] md:text-center">
        <Image
          src="/icons/icon-512.png"
          alt=""
          width={96}
          height={96}
          priority
          className="size-24 rounded-2xl shadow-lg ring-1 ring-white/20"
        />
        <p className="text-4xl font-extrabold tracking-tight lg:text-5xl">{APP_NAME}</p>
        <p className="max-w-sm text-base leading-relaxed text-primary-foreground/90">{APP_TAGLINE}</p>
      </div>

      <div className="bg-brand-gradient pt-[calc(1rem+env(safe-area-inset-top))] pr-[max(1.25rem,env(safe-area-inset-right))] pb-4 pl-[max(1.25rem,env(safe-area-inset-left))] text-primary-foreground md:hidden">
        <p className="flex items-center gap-2 text-base font-bold tracking-tight">
          <Image src="/icons/icon-192.png" alt="" width={28} height={28} className="size-7 rounded-md" />
          {APP_NAME}
        </p>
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
