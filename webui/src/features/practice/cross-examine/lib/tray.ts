/** Pure rules for the Find the liar accusation tray: which of the three choices are made and whether Accuse is ready. No I/O. */

export interface TrayPick {
  liar: number | null;
  sentence: number | null;
  evidence: number | null;
  sure: string | null;
}

export interface TrayStep {
  label: string;
  done: boolean;
}

/** The three things an accusation needs, in the order the tray asks for them. */
export function traySteps(pick: TrayPick): TrayStep[] {
  return [
    { label: "The lie", done: pick.liar !== null && pick.sentence !== null },
    { label: "The proof", done: pick.evidence !== null },
    { label: "How sure", done: pick.sure !== null },
  ];
}

export function canAccuse(pick: TrayPick): boolean {
  return traySteps(pick).every((step) => step.done);
}

/** Shown under the disabled Accuse button: names the first step still missing. */
export function trayHint(pick: TrayPick): string {
  const missing = traySteps(pick).find((step) => !step.done);
  if (!missing) return "Ready. Accuse when you are happy with it.";
  if (missing.label === "The lie") return "Tap the sentence you think is a lie.";
  if (missing.label === "The proof") return "Tap the evidence that breaks it.";
  return "Say how sure you are.";
}
