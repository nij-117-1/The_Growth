/** Fixed (not AI) safety card for water, first aid and contact subjects. */
import Link from "next/link";
import { SAFETY_CARDS, type SkillRisk } from "../lib/risk";

export function RiskSafetyCard({ risk }: { risk: SkillRisk }) {
  const card = SAFETY_CARDS[risk];
  return (
    <div role="note" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
      <h2 className="font-semibold">{card.title}</h2>
      <ul className="list-disc pl-5">
        {card.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <Link href={card.href} className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 sm:min-h-8">
        See the safe steps
      </Link>
    </div>
  );
}
