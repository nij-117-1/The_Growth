/** Pure rules for Case File: cleaning a generated case and grading an answer. No I/O. */
import { VERDICTS, type CaseOutput, type Claim, type DeductionCase, type Verdict } from "../types";

export const MIN_CLAIMS = 3;
export const MAX_CLAIMS = 5;

export type Outcome = "clean" | "too-far" | "too-cautious" | "missing-proof" | "extra-pins";

/** Drops claims whose answer key is unusable, and turns scrap numbers into indexes. */
export function toCase(output: CaseOutput): DeductionCase {
  const claims: Claim[] = [];
  for (const item of output.claims) {
    if (item.verdict === "Not shown") {
      claims.push({ ...item, proof: [] });
      continue;
    }
    const proof = [...new Set(item.proof)].map((n) => n - 1);
    if (!proof.length || proof.some((i) => i < 0 || i >= output.scraps.length)) continue;
    claims.push({ ...item, proof });
  }
  return { title: output.title, scraps: output.scraps, claims };
}

/** Keeps only claims where a second reader, who never saw the key, reached the same verdict. */
export function agreedClaims(claims: readonly Claim[], solved: readonly { verdict: Verdict }[]): Claim[] {
  return claims.filter((claim, i) => solved[i]?.verdict === claim.verdict).slice(0, MAX_CLAIMS);
}

export function grade(claim: Claim, pick: Verdict, pins: readonly number[]): Outcome {
  // VERDICTS runs from the strongest statement to the weakest.
  const gap = VERDICTS.indexOf(pick) - VERDICTS.indexOf(claim.verdict);
  if (gap < 0) return "too-far";
  if (gap > 0) return "too-cautious";
  // "Not shown" has no proof, so any pinned scrap is an extra pin.
  if (claim.verdict === "Not shown") return pins.length ? "extra-pins" : "clean";
  if (!claim.proof.every((i) => pins.includes(i))) return "missing-proof";
  return pins.some((i) => !claim.proof.includes(i)) ? "extra-pins" : "clean";
}

/** One line of advice from the outcomes of a finished case. */
export function habit(outcomes: readonly Outcome[]): string {
  const count = (wanted: Outcome) => outcomes.filter((o) => o === wanted).length;
  const far = count("too-far");
  const cautious = count("too-cautious");
  if (far > cautious) return "You tend to jump too far. Before choosing, ask what else could explain the scraps.";
  if (cautious > far) return "You tend to hold back. If only one explanation fits, say so.";
  if (far) return "You missed in both directions. Decide what each scrap shows before combining them.";
  if (count("missing-proof") || count("extra-pins")) return "Your verdicts were right. Now tighten your proof: only what is needed.";
  return "Every deduction was clean. Try a harder level.";
}
