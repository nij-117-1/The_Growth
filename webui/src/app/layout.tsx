// src/app/layout.tsx
/**
 * Root Layout Component.
 * Establishes global fonts, styles, and providers. 
 * Fixed: Removed fixed h-screen/w-screen and overflow-hidden to allow native page scrolling.
 */
import type { Metadata, Viewport } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { APP_NAME, APP_TAGLINE } from "@/lib/site";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans"
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_TAGLINE,
};

// Lets env(safe-area-inset-*) report real values on phones with notches and home bars.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html 
      lang="en" 
      suppressHydrationWarning 
      className={cn("font-sans", geist.variable, jetbrainsMono.variable)}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-background font-sans antialiased"
      >
        <TooltipProvider>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
            {children}
          </ThemeProvider>
          <Toaster richColors closeButton />
        </TooltipProvider>
      </body>
    </html>
  );
}