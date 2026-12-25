/** Multiple choice built and checked in code. Pure. */
export interface Choice {
  options: string[];
  answer: string;
}

const key = (text: string) => text.normalize("NFKC").trim().toLocaleLowerCase();

/** Mixes the right answer with up to three distinct wrong ones. */
export function buildChoice(correct: string, wrong: readonly string[], random: () => number = Math.random): Choice {
  const answer = correct.trim();
  const seen = new Set([key(answer)]);
  const options = [answer];
  for (const item of wrong) {
    const text = item.trim();
    if (!text || seen.has(key(text)) || options.length >= 4) continue;
    seen.add(key(text));
    options.push(text);
  }
  if (!answer || options.length < 2) throw new Error("The model wrote an unusable question. Please try again.");
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { options, answer };
}
