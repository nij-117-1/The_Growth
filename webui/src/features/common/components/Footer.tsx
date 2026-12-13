// src/features/common/components/Footer.tsx
/**
 * Standard Application Footer. Theme tokens only, so it works in light and dark.
 */
export function Footer() {
  return (
    <footer className="w-full border-t bg-muted/40 py-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
        <p className="text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} Enterprise Solutions. All rights reserved.
        </p>
        <div className="flex gap-2 text-sm text-muted-foreground">
          <a href="#" className="inline-flex min-h-11 items-center rounded-md px-3 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8">Privacy Policy</a>
          <a href="#" className="inline-flex min-h-11 items-center rounded-md px-3 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8">Terms of Service</a>
        </div>
      </div>
    </footer>
  );
}
