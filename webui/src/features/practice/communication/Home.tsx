/** One starting point: what do you want to get better at? */
import Link from "next/link";

const CHOICES = [
  { want: "Present without freezing", ladder: "public-speaking", href: "/practice/speech-rehearsal", first: "Record one minute of a talk" },
  { want: "Speak clearly at work and in daily life", ladder: "speaking", href: "/practice/clarity-trainer", first: "Try one real situation" },
  { want: "Listen better", ladder: "listening", href: "/practice/listen-back", first: "Hear a short talk and play it back" },
  { want: "Tell stories people remember", ladder: "storytelling", href: "/practice/story-bank", first: "Save one true moment" },
  { want: "Write so people act on it", ladder: "writing", href: "/linguistic/rewriter", first: "Fix a message yourself, then compare" },
  { want: "Read and understand more", ladder: "reading", href: "/reader", first: "Open something and ask to be checked" },
  { want: "Use a new language", ladder: "second-language", href: "/linguistic/today", first: "Do today’s session" },
];

export function CommunicationHome() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {CHOICES.map((choice) => (
        <li key={choice.ladder} className="space-y-2 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">{choice.want}</h2>
          <p className="text-sm text-muted-foreground">First try: {choice.first}.</p>
          <div className="flex flex-wrap gap-2">
            <Link className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring" href={choice.href}>
              Try it
            </Link>
            <Link className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm focus-visible:ring-2 focus-visible:ring-ring" href={`/skills/${choice.ladder}`}>
              Check where I am
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
