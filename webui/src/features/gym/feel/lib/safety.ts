/**
 * A small local check for words that suggest danger, so a kind message can show without any AI.
 * Mostly English and deliberately narrow: it will miss things, so screens also say where to get help.
 */
const DANGER = [
  /\bsuicid(e|al)\b/,
  /\b(kill|hurt|harm|cut)(ing)? (myself|himself|herself|themsel(f|ves))\b/,
  /\bself[- ]?harm/,
  /\b(end(ing)?|take|taking) my (own )?life\b/,
  /\b(want|wish|going) (to die|i was dead|i were dead)\b/,
  /\bbetter off dead\b/,
  /\b(don'?t|do not) want to (live|be alive)\b/,
  /\b(want|going|plan(ning)?) to (kill|hurt|stab|shoot) (him|her|them|someone|somebody|people|you|my \w+)\b/,
  /\b(he|she|they) (hits?|beats?|chokes?|threatens?) me\b/,
  /\b(afraid|scared|fear) for my (life|safety)\b/,
  /\bend it all\b/,
  // A few clear phrases in other languages (Spanish, French, German, Hindi). Not reviewed by a clinician.
  /\b(quiero morir(me)?|me quiero morir|suicidarme)\b/,
  /\b(je veux mourir|me suicider)\b/,
  /\b(ich will sterben|selbstmord)\b/,
  /\b(marna chaht[ai]|khudkushi|aa?tmahatya)\b/,
  /आत्महत्या|खुदकुशी|मरना चाहत/,
];

export function suggestsDanger(text: string): boolean {
  const plain = text.toLowerCase().replace(/’/g, "'");
  return DANGER.some((pattern) => pattern.test(plain));
}
