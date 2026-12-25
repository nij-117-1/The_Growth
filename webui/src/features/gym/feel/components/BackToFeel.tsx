import Link from "next/link";

export function BackToFeel() {
  return (
    <nav aria-label="Back" className="text-sm">
      <Link href="/gym/feel" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring">
        ← Feel
      </Link>
    </nav>
  );
}
