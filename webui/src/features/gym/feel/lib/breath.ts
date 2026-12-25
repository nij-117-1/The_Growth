/** Pure breathing rhythm: in for 4 seconds, out for 6. */
export const BREATH = { in: 4, out: 6 } as const;

export function breathAt(second: number): { phase: "in" | "out"; left: number } {
  const at = second % (BREATH.in + BREATH.out);
  return at < BREATH.in ? { phase: "in", left: BREATH.in - at } : { phase: "out", left: BREATH.in + BREATH.out - at };
}
