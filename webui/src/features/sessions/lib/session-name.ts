// src/features/sessions/lib/session-name.ts
/**
 * Names a session after the user's first query. No model is called: the name is the query itself,
 * shortened. It is read from the data the tool already saves in the session, so tools need no
 * extra code at their submit buttons. A session the user renamed is never touched.
 *
 * Pure (no server imports), so it can be tested in plain Node.
 */

export const DEFAULT_SESSION_NAME = "New session";
const NAME_MAX = 60;

/** True for a name the app gave, including the older "Session 3" style. */
export function isDefaultSessionName(name: string): boolean {
  return /^(New session|Session \d+)$/.test(name);
}

/** One line, at most 60 characters. Null when there is nothing readable. */
export function toSessionName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim().replace(/\s+/g, " ");
  // "__random__"-style markers mean the user did not type anything.
  if (!text || /^(__.*__|random)$/i.test(text)) return null;
  const chars = Array.from(text);
  if (chars.length <= NAME_MAX) return text;
  let cut = chars.slice(0, NAME_MAX - 1).join("");
  // UTF-16 length can exceed the character count (emoji), and the rename schema checks length.
  while (cut.length > NAME_MAX - 1) cut = Array.from(cut).slice(0, -1).join("");
  return `${cut.trimEnd()}…`;
}

type Json = Record<string, unknown>;

function asObject(value: unknown): Json {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : {};
}

function first(...values: unknown[]): string | null {
  for (const value of values) {
    const name = toSessionName(value);
    if (name) return name;
  }
  return null;
}

/** The first message the user wrote in a chat transcript. */
function firstUserMessage(value: unknown): string | null {
  if (!Array.isArray(value)) return null;
  return first(value.map(asObject).find((message) => message.role === "user")?.content);
}

/** Threads are saved newest first, so the first query is the last entry. */
function firstAsked(value: unknown): string | null {
  return Array.isArray(value) ? first(asObject(value.at(-1)).label) : null;
}

/** A form draft counts only once it has a result: before that the user may still be typing. */
function submitted(draft: unknown, pick: (form: Json, result: Json) => unknown[]): string | null {
  const { form, result } = asObject(draft);
  return result ? first(...pick(asObject(form), asObject(result))) : null;
}

/** Saved storage key → how to read the first query from its value. Order is priority. */
const SOURCES: Array<[key: string, read: (value: unknown) => string | null]> = [
  // Conversations
  ["learning.explainer.explain.history.v1", firstAsked],
  ["learning.explainer.feynman.history.v1", firstAsked],
  ["learning.explainer.socratic.history.v1", firstAsked],
  ["learning.conceptual-bridge.thread.v1", firstAsked],
  ["linguistic.roleplay.history.v1", firstUserMessage],
  ["linguistic.lesson.tutor.history.v1", firstUserMessage],
  ["practice.socratic.messages.v2", firstUserMessage],

  // Generators
  ["learning.explainer.atoz.v1", (v) => submitted(v, (form, result) => [result.topic, form.topic])],
  ["learning.explainer.atozpointer.v1", (v) => submitted(v, (form, result) => [result.topic, form.topic])],
  ["learning.tutor.explain.v1", (v) => submitted(v, (form) => [form.user_query])],
  ["practice.testing-portal.answer.v1", (v) => submitted(v, (form) => [form.question])],
  ["practice.testing-portal.mcq.v1", (v) => submitted(v, (form) => [form.topic])],
  ["practice.testing-portal.theoretical.v1", (v) => submitted(v, (form) => [form.topic])],
  ["practice.testing-portal.solver.v1", (v) => submitted(v, (form) => [form.question, form.context])],
  ["practice.grader.v1", (v) => submitted(v, (form) => [form.question_asked, form.scenario])],
  ["practice.observation-trainer.form.v1", (v) => submitted(v, (form) => [form.training_scenario])],
  ["practice.joke-coach.workshop.v1", (v) => submitted(v, (form) => [form.joke])],
  ["practice.joke-coach.practice.v2", (v) => submitted(v, (form) => [form.session_goal])],
  ["tools.charts.generate.v1", (v) => submitted(v, (form) => [form.custom_instructions, form.data_input])],
  ["tools.diagram.generate.v2", (v) => submitted(v, (form) => [form.instruction])],

  // Practice rounds. What the user typed wins; otherwise the generated title or chosen topic.
  // Never read a solution or a mystery item: the name would give the answer away.
  ["practice.debate.session.v2", (v) => first(asObject(v).topic)],
  ["practice.battleground.session.v2", (v) => first(asObject(asObject(v).context).domain)],
  [
    "practice.clarity-trainer.form.v2",
    (v) => submitted(v, (form) => [form.real_situation, form.user_context]),
  ],
  ["practice.clarity-trainer.round.v2", (v) => first(asObject(asObject(v).scenario).title)],
  ["practice.flattery-trainer.session.v1", (v) => first(asObject(asObject(v).scenario).title)],
  ["practice.executive-eq.session.v2", (v) => first(asObject(asObject(v).scenario).scenario_title)],
  ["practice.negotiation.form.v2", (v) => submitted(v, (form) => [form.user_context])],
  ["practice.negotiation.session.v2", (v) => first(asObject(asObject(v).scenario).title)],
  ["practice.foresight-trainer.form.v3", (v) => submitted(v, (form) => [form.user_context])],
  ["practice.foresight-trainer.session.v3", (v) => first(asObject(asObject(v).scenario).theme)],
  ["practice.guess-game.form.v1", (v) => submitted(v, (form) => [form.vocabulary_theme])],
  ["practice.guess-game.session.v1", (v) => first(asObject(v).category)],
  // The case title, which gives no answer away.
  ["practice.deduction.game.v1", (v) => first(asObject(asObject(v).data).title)],
  ["practice.cross-examine.game.v1", (v) => first(asObject(asObject(v).data).title)],
  ["practice.cross-examine.liar.v1", (v) => first(asObject(asObject(v).data).title)],
  ["practice.puzzle.form.v1", (v) => submitted(v, (form) => [form.field_of_interest])],
  ["practice.puzzle.round.v3", (v) => first(asObject(asObject(v).settings).target_domain)],
  ["practice.riddle.form.v1", (v) => submitted(v, (form) => [form.field_of_interest])],
  ["practice.riddle.round.v2", (v) => first(asObject(asObject(v).riddle).target_domain)],
  ["practice.interview.session.v2", (v) => first(asObject(asObject(v).setup).position_role)],
];

/** The name for a session's saved data, or null when the user has not asked anything yet. */
export function deriveSessionName(data: Record<string, string>): string | null {
  for (const [key, read] of SOURCES) {
    const raw = data[key];
    if (!raw) continue;
    try {
      const name = read(JSON.parse(raw));
      if (name) return name;
    } catch {
      // A damaged value only means this key gives no name.
    }
  }
  return null;
}
