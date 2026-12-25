/** Back link and heading shared by studio screens. */
import Link from "next/link";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export function ToolFrame({
  back,
  backLabel,
  title,
  blurb,
  wide,
  children,
}: {
  back: string;
  backLabel: string;
  title: string;
  blurb: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`mx-auto w-full space-y-4 ${wide ? "max-w-6xl" : "max-w-3xl"}`}>
      <SetPageTitle title="" />
      <nav aria-label="Back" className="text-sm">
        <Link href={back} className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6">
          ← {backLabel}
        </Link>
      </nav>
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{blurb}</p>
      </header>
      {children}
    </div>
  );
}
