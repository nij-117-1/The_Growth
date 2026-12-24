/** Starter sentences, by the language they are written in. Shown while the text box is empty. */
const EXAMPLES: Record<string, string[]> = {
  english: ["Could you say that again, a bit more slowly?", "I'm running ten minutes late, sorry!", "The early bird catches the worm."],
  spanish: ["¿Puedes repetirlo más despacio?", "Perdón, llego diez minutos tarde.", "A quien madruga, Dios le ayuda."],
  french: ["Pouvez-vous répéter plus lentement ?", "Désolé, j'ai dix minutes de retard.", "L'avenir appartient à ceux qui se lèvent tôt."],
  german: ["Kannst du das bitte langsamer wiederholen?", "Entschuldigung, ich komme zehn Minuten später.", "Morgenstund hat Gold im Mund."],
  hindi: ["क्या आप इसे धीरे से दोबारा कह सकते हैं?", "माफ़ कीजिए, मैं दस मिनट देर से पहुँचूँगा।", "जल्दी उठने वाला ही बाज़ी मारता है।"],
  japanese: ["もう少しゆっくり言っていただけますか。", "すみません、10分ほど遅れます。", "早起きは三文の徳。"],
};

export function examplesFor(language: string): string[] {
  return EXAMPLES[language.trim().toLowerCase()] ?? [];
}
