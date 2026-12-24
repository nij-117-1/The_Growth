/**
 * Turns a joke review into Markdown with ## sections and ### items, for MarkdownContent
 * layout="cards" and for copy and download. Pure.
 */
import type { JokeReview } from "../types";
import { humanize } from "./labels";

/** One list item per line: model text must not add headings or break a card. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function list(items: string[], empty: string): string {
  const lines = items.map(oneLine).filter(Boolean).map((item) => `- ${item}`);
  return lines.length > 0 ? lines.join("\n") : empty;
}

export function reviewMarkdown(review: JokeReview): string {
  const backup = oneLine(review.backup_punchline);
  return [
    "## Fix first",
    list(review.weaknesses, "Nothing major."),
    "## Keep",
    list(review.strengths, "Nothing stands out yet."),
    "## How to tell the stronger version",
    list(review.delivery_tips, "Say it plainly and pause before the punchline."),
    ...(backup ? [`**If it gets silence:** ${backup}`] : []),
    "## More detail",
    "### What changed in the rewrite",
    list(review.changes_made, "No changes listed."),
    "### Risks in the room",
    list(review.risks, "No clear risks."),
    "### Why it works (or does not)",
    oneLine(review.how_it_works),
    "### Scores for your version",
    list(
      [
        `Humor: ${review.humor_score.toFixed(1)}/10`,
        `Originality: ${review.originality_score.toFixed(1)}/10`,
        `Ease of delivery: ${review.delivery_score.toFixed(1)}/10`,
        `Content level: ${humanize(review.appropriateness)}`,
      ],
      "",
    ),
  ].join("\n\n");
}
