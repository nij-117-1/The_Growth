import Link from "next/link";

export function ScreenHeader({ title, blurb }: { title: string; blurb: string }) {
  return (
    <>
      <nav aria-label="Back" className="text-sm">
        <Link
          href="/gym/create"
          className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          ← Create
        </Link>
      </nav>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{blurb}</p>
      </header>
    </>
  );
}
