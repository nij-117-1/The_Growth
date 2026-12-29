/** Pure rules for Cross-Examine: checking a generated case and marking an accusation. No I/O. */
import type { Draft, Pick3, PublicCase, SecretCase, Solution } from "../types";

/** Null when the answer key points at something that does not exist. */
export function toSecretCase(draft: Draft): SecretCase | null {
  const liar = draft.liar - 1;
  const mistaken = draft.mistaken - 1;
  const sentence = draft.lie_sentence - 1;
  const evidence = draft.lie_evidence - 1;
  if (!draft.witnesses[liar] || !draft.witnesses[mistaken] || liar === mistaken) return null;
  if (!draft.witnesses[liar].statement[sentence] || !draft.evidence[evidence]) return null;
  return {
    truth: draft.truth,
    title: draft.title,
    incident: draft.incident,
    evidence: draft.evidence,
    witnesses: draft.witnesses,
    key: { liar, sentence, evidence },
    mistaken,
    lieWhy: draft.lie_why,
    mistakeWhy: draft.mistake_why,
    crackingQuestion: draft.cracking_question,
  };
}

/** A case is fair only if a reader without the key lands on the same liar, sentence and evidence. */
export function solverAgrees(secret: SecretCase, solution: Solution): boolean {
  const { liar, sentence, evidence } = secret.key;
  return solution.sound && solution.liar - 1 === liar && solution.sentence - 1 === sentence && solution.evidence - 1 === evidence;
}

/** Reorders witnesses and evidence, because the writer tends to put the liar and the proof first. */
export function shuffleCase(secret: SecretCase, random: () => number = Math.random): SecretCase {
  const order = (length: number) => {
    const list = Array.from({ length }, (_, i) => i);
    for (let i = length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  };
  const witnesses = order(secret.witnesses.length);
  const evidence = order(secret.evidence.length);
  return {
    ...secret,
    witnesses: witnesses.map((i) => secret.witnesses[i]!),
    evidence: evidence.map((i) => secret.evidence[i]!),
    key: {
      liar: witnesses.indexOf(secret.key.liar),
      sentence: secret.key.sentence,
      evidence: evidence.indexOf(secret.key.evidence),
    },
    mistaken: witnesses.indexOf(secret.mistaken),
  };
}

export function toPublicCase({ title, incident, evidence, witnesses }: SecretCase): PublicCase {
  return { title, incident, evidence, witnesses: witnesses.map(({ name, role, statement }) => ({ name, role, statement })) };
}

export type Outcome = "cracked" | "liar-only" | "accused-mistaken" | "accused-honest";

export function mark(key: Pick3, mistaken: number, pick: Pick3): Outcome {
  if (pick.liar !== key.liar) return pick.liar === mistaken ? "accused-mistaken" : "accused-honest";
  return pick.sentence === key.sentence && pick.evidence === key.evidence ? "cracked" : "liar-only";
}
