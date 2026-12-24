/** Copy / Download text for a generated persona. Pure. */
import type { PersonaResponse } from "../types";

export function personaToMarkdown(result: PersonaResponse): string {
  return `# ${result.persona_name}\n\n${result.generated_persona_system_prompt.trim()}\n\nSeed: ${result.seed_used}\n`;
}
