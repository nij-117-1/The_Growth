/** Pure helpers for diagram code: cleanup, checks and plain-language errors. */

/** Removes a Markdown code fence the model (or a paste) wraps around the code. */
export function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("<")) return trimmed;
  const match = trimmed.match(/```[\w-]*[ \t]*\n([\s\S]*?)\n?[ \t]*```/);
  return match ? match[1].trim() : trimmed;
}

/** Returns why this cannot be Draw.io XML, or null. Parsing is checked by the caller (needs a DOM). */
export function drawioShapeError(xml: string): string | null {
  return /<(mxfile|mxGraphModel)[\s>/]/.test(xml) ? null : "The code has no <mxfile> or <mxGraphModel> element.";
}

export interface MermaidErrorInfo {
  summary: string;
  /** The line of code Mermaid stopped at, when it says. */
  line?: { number: number; text: string };
}

export function explainMermaidError(message: string, code: string): MermaidErrorInfo {
  if (/no diagram type detected/i.test(message)) {
    return { summary: 'The first line must name the diagram type, for example "flowchart TD" or "sequenceDiagram".' };
  }
  const reported = Number(message.match(/(?:parse|lexical) error on line (\d+)/i)?.[1]);
  if (reported) {
    // Mermaid can point past the end (something left open), and ignores comments when counting.
    const lines = code.trimEnd().split("\n");
    const number = Math.min(reported, lines.length);
    return {
      summary: `Mermaid could not read the code near line ${number}.`,
      line: { number, text: lines[number - 1].trim() },
    };
  }
  return { summary: "Mermaid could not read this code." };
}
