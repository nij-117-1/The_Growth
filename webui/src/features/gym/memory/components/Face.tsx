/** A simple drawn face with one standout feature. No external images. */
import type { FeatureId } from "../lib/generate";

const line = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round" } as const;

const EXTRAS: Record<FeatureId, React.ReactNode> = {
  glasses: <path {...line} d="M24 38a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M58 38a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M42 38h16" />,
  moustache: <path fill="currentColor" d="M50 57c-8-7-20-4-24 4 8-2 18 1 24-1 6 2 16-1 24 1-4-8-16-11-24-4z" />,
  beard: <path fill="currentColor" d="M20 55c4 28 16 37 30 37s26-9 30-37c-10 12-18 6-30 6s-20 6-30-6z" />,
  tophat: <path fill="currentColor" d="M32 0h36v20h14v7H18v-7h14z" />,
  curls: <path {...line} strokeWidth={5} d="M20 34a8 8 0 0 1 4-14a9 9 0 0 1 14-8a10 10 0 0 1 20-2a10 10 0 0 1 18 8a9 9 0 0 1 6 14" />,
  earrings: <path {...line} d="M10 62a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M78 62a6 6 0 1 0 12 0a6 6 0 1 0 -12 0" />,
  bowtie: <path fill="currentColor" d="M50 90L32 81v18zM50 90l18-9v18z" />,
  freckles: <path {...line} strokeWidth={4} d="M28 50h.1M34 54h.1M28 58h.1M72 50h.1M66 54h.1M72 58h.1" />,
  plaster: <path {...line} strokeWidth={8} d="M63 62l13-12" />,
  longhair: <path {...line} strokeWidth={7} d="M14 92V44C14 0 86 0 86 44v48" />,
  headphones: <path {...line} strokeWidth={6} d="M16 46C12-4 88-4 84 46M16 42v18M84 42v18" />,
  eyepatch: <path fill="currentColor" stroke="currentColor" strokeWidth={2} d="M20 24l60 22-1 1-13-3c-1 10-15 10-16-2l-30-16z" />,
};

export function Face({ feature }: { feature: FeatureId }) {
  return (
    <svg viewBox="0 0 100 100" className="size-24 shrink-0 text-foreground" aria-hidden="true">
      <circle {...line} cx="50" cy="50" r="34" />
      <circle cx="35" cy="38" r="3" fill="currentColor" />
      <circle cx="65" cy="38" r="3" fill="currentColor" />
      <path {...line} d="M38 68q12 8 24 0" />
      {EXTRAS[feature]}
    </svg>
  );
}
