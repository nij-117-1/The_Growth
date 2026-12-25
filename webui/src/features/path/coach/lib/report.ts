/** The progress report a learner can hand to a coach who does not use the app. */
import { escapeLine } from "../../known/lib/known";
import { formatDate, formatValue } from "../../scores/lib/values";
import type { CareerPath } from "../../types";
import type { Grant, SharedMeasure } from "../types";
import { isConfirmed } from "./rules";

export function toReport(path: CareerPath, grants: Grant[], measures: SharedMeasure[] | null, day: string): string {
  const own = grants.filter((grant) => grant.pathId === path.id);
  const points = path.stages.flatMap((stage) => stage.checkpoints);
  const lines = [
    `# Progress report: ${escapeLine(path.goal)}`,
    "",
    `${escapeLine(path.field)}. Made on ${formatDate(day)}. ${points.filter((p) => p.done).length} of ${points.length} checkpoints ticked.`,
  ];
  for (const stage of path.stages) {
    lines.push("", `## ${escapeLine(stage.title)}${stage.id === path.stageId ? " (working on now)" : ""}`);
    if (stage.summary) lines.push("", escapeLine(stage.summary));
    if (stage.checkpoints.length) lines.push("");
    for (const point of stage.checkpoints) {
      const confirmed = own.some((grant) => isConfirmed(grant, point)) ? " (coach confirmed)" : "";
      lines.push(`- [${point.done ? "x" : " "}] ${escapeLine(point.text)}${confirmed}`);
    }
  }
  if (measures?.length) {
    lines.push("", "## Results");
    for (const measure of measures) {
      const target = measure.target === null ? "" : ` (target ${formatValue(measure.target, measure.unit)})`;
      lines.push("", `### ${escapeLine(measure.name)}${escapeLine(target)}`, "");
      if (!measure.results.length) lines.push("No results yet.");
      for (const result of measure.results) lines.push(`- ${formatDate(result.date)}: ${escapeLine(formatValue(result.value, measure.unit))}`);
    }
  }
  return `${lines.join("\n")}\n`;
}
