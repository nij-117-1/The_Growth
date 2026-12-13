// src/features/auth/components/auth-layout.tsx
/**
 * Shared split-layout shell for unauthenticated pages.
 * Left panel: branded gradient with logo and tagline (desktop only).
 * Right panel: form content on bg-background.
 * Mobile: condensed gradient header above the form.
 * The gradient matches the Navbar.
 */

import { ReactNode } from "react";
import Image from "next/image";
import { APP_NAME, APP_TAGLINE } from "@/lib/site";

interface AuthLayoutProps {
  children: ReactNode;
  heading: string;
  subheading: string;
}

const NAVBAR_GRADIENT = "linear-gradient(90deg, #5F1EBE 0%, #2874F0 67%, #0F5FDC 100%)";
const NAVBAR_GRADIENT_VERTICAL = "linear-gradient(180deg, #5F1EBE 0%, #2874F0 67%, #0F5FDC 100%)";

export function AuthLayout({ children, heading, subheading }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background md:flex-row">
      <div
        className="relative hidden overflow-hidden md:flex md:w-2/5 md:flex-col md:items-center md:justify-center"
        style={{ background: NAVBAR_GRADIENT_VERTICAL }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:18px_18px]" />
        <div className="relative z-10 flex flex-col items-center gap-6 px-10 text-center">
          <Image src="/logo.svg" alt="Logo" width={200} height={34} className="h-auto w-48 brightness-0 invert" priority />
          <h2 className="text-4xl font-extrabold tracking-tight text-white lg:text-5xl">{APP_NAME}</h2>
          <p className="max-w-sm text-base leading-relaxed text-white/80">{APP_TAGLINE}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 px-5 py-5 md:hidden" style={{ background: NAVBAR_GRADIENT }}>
        <Image src="/logo.svg" alt="Logo" width={110} height={20} className="h-5 w-auto brightness-0 invert" priority />
        <span className="text-sm font-bold text-white/20">|</span>
        <div>
          <h2 className="text-base font-bold tracking-tight text-white">{APP_NAME}</h2>
          <p className="text-xs text-white/70">{subheading}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 md:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{heading}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{subheading}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
