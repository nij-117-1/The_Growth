/** The written debrief as Markdown: "##" sections and "###" items, so it renders as cards and exports cleanly. */
import type { EvaluateSessionResponse, InternalPosition, NegotiationScenario } from "../types";

function list(items: string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

function section(title: string, body: string): string {
  return body ? `## ${title}\n\n${body}` : "";
}

/** A card title must stay on one line. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function reportMarkdown(
  report: EvaluateSessionResponse,
  scenario: NegotiationScenario,
  position?: InternalPosition,
): string {
  const moments = (report.moments ?? [])
    .map((m) => `### “${oneLine(m.you_said)}”\n\n**Try:** ${m.try_instead}\n\n${m.why}`)
    .join("\n\n");
  const hidden = [
    `**Their goal:** ${scenario.opponent_goal}`,
    `**Their limits:** ${scenario.opponent_constraints}`,
    position?.concessions_made.length ? `**What they gave up:**\n\n${list(position.concessions_made)}` : "",
    position ? `**Their satisfaction at the end:** ${position.satisfaction}/10` : "",
  ];
  return [
    section("Lines to try next time", moments),
    section("What you did well", list(report.strengths)),
    section("Work on next", list(report.areas_for_improvement)),
    section("What they were really after", hidden.filter(Boolean).join("\n\n")),
    section("Remember", list(report.key_takeaways)),
    section("Further reading (AI-suggested, check it exists)", list(report.suggested_resources)),
  ]
    .filter(Boolean)
    .join("\n\n");
}
