/**
 * A concept: a short lesson, and three levels of questions made by code. The AI writes the lesson and
 * the rules. This file checks the rules before they are saved: the short method (`answer`) must match
 * the long calculation (`direct`) on many random inputs, or the concept is refused. Pure.
 */
import { z } from "zod";
import { createRng, type Rng } from "../../think/lib/rng";
import { evaluate, MAX_EXPR_LENGTH, namesIn, placeholdersIn, render, type Env } from "./expr";

export const LEVEL_COUNT = 3;
const NAME = /^[a-z][a-z0-9]{0,7}$/;
const SAMPLES = 200;
const MAX_RANGE = 1000;

const text = (max: number) => z.string().trim().min(1).max(max);
const expr = z.string().trim().min(1).max(MAX_EXPR_LENGTH);

export const LevelRuleSchema = z.object({
  vars: z
    .array(z.object({ name: z.string().regex(NAME, "lower-case name, 1 to 8 letters or digits"), min: z.number().int(), max: z.number().int() }))
    .min(1)
    .max(4)
    .describe("Random whole-number inputs. Each has an inclusive range min to max."),
  derive: z
    .array(z.object({ name: z.string().regex(NAME), expr }))
    .max(4)
    .describe("Values worked out from the inputs, in order. Each may use inputs and earlier derived names."),
  prompt: text(200).describe("The question shown. Put values in braces, for example {a} or {a+b}."),
  answer: expr.describe("The SHORT METHOD as a formula, using inputs and derived names. This is the answer the trick gives."),
  direct: expr.describe("The LONG WAY: the same answer worked out directly from the numbers in the prompt. Must equal answer for every input."),
  steps: z.array(text(200)).min(1).max(4).describe("Method lines shown after a miss. Values in braces, for example {a*b}."),
});

export const ConceptSchema = z.object({
  title: text(60),
  summary: text(200).describe("One line on what the trick is for."),
  lesson: z.array(text(240)).min(2).max(8).describe("The idea in short plain steps, why it works."),
  example: z.object({
    question: text(200),
    steps: z.array(text(200)).min(1).max(6),
    answer: text(80),
  }),
  mistakes: z.array(text(200)).min(1).max(4).describe("Common slips to avoid."),
  levels: z.array(LevelRuleSchema).length(LEVEL_COUNT).describe("Three levels, from easiest to hardest."),
});

export const StoredConceptSchema = ConceptSchema.extend({ id: z.string().regex(/^[a-z0-9-]{4,40}$/) });
export type LevelRule = z.infer<typeof LevelRuleSchema>;
export type Concept = z.infer<typeof StoredConceptSchema> & { builtin?: boolean };
export type ConceptDraft = z.infer<typeof ConceptSchema>;

/** Random inputs for one sample, with derived values added in order. */
function sampleEnv(rule: LevelRule, rng: Rng): Env {
  const env: Record<string, number> = {};
  for (const v of rule.vars) env[v.name] = rng.int(v.min, v.max);
  for (const d of rule.derive) env[d.name] = evaluate(d.expr, env);
  return env;
}

/**
 * Checks one level. Returns a reason string when it is not usable, or null when it is. Checks
 * names, ranges, that every expression and template parses and uses only known names, and that the
 * short method and the long way agree on many random inputs.
 */
export function checkLevel(rule: LevelRule, seed = 1): string | null {
  const names = new Set<string>();
  for (const v of rule.vars) {
    if (names.has(v.name)) return `name "${v.name}" is used twice`;
    if (v.min > v.max) return `range for "${v.name}" is empty (min above max)`;
    if (Math.abs(v.min) > MAX_RANGE || Math.abs(v.max) > MAX_RANGE) return `range for "${v.name}" is too large`;
    names.add(v.name);
  }
  for (const d of rule.derive) {
    if (names.has(d.name)) return `name "${d.name}" is used twice`;
    try {
      const used = namesIn(d.expr);
      const unknown = used.find((n) => !names.has(n));
      if (unknown) return `"${d.name}" uses unknown name "${unknown}"`;
    } catch (error) {
      return `"${d.name}" is not valid arithmetic: ${(error as Error).message}`;
    }
    names.add(d.name);
  }
  const checkExpr = (label: string, source: string): string | null => {
    try {
      const unknown = namesIn(source).find((n) => !names.has(n));
      return unknown ? `${label} uses unknown name "${unknown}"` : null;
    } catch (error) {
      return `${label} is not valid arithmetic: ${(error as Error).message}`;
    }
  };
  const bad = checkExpr("answer", rule.answer) ?? checkExpr("direct", rule.direct);
  if (bad) return bad;
  // Method steps may also use {answer}, the value the short method gives.
  const templateNames = new Set([...names, "answer"]);
  for (const template of [rule.prompt, ...rule.steps]) {
    for (const inside of placeholdersIn(template)) {
      const unknown = namesIn(inside).find((n) => !templateNames.has(n));
      if (unknown) return `"{${inside}}" uses unknown name "${unknown}"`;
    }
  }

  const rng = createRng(seed);
  for (let i = 0; i < SAMPLES; i++) {
    const env = sampleEnv(rule, rng);
    let short: number;
    let long: number;
    try {
      short = evaluate(rule.answer, env);
      long = evaluate(rule.direct, env);
      render(rule.prompt, env);
    } catch (error) {
      return `could not work out a sample: ${(error as Error).message}`;
    }
    if (Math.abs(short - long) > 1e-9) {
      return `the short method gives ${short} but the long way gives ${long}`;
    }
  }
  return null;
}

/** Checks a whole concept. Returns a reason, or null when it can be saved. */
export function checkConcept(concept: ConceptDraft): string | null {
  for (let i = 0; i < concept.levels.length; i++) {
    const problem = checkLevel(concept.levels[i], 1000 + i);
    if (problem) return `Level ${i + 1}: ${problem}`;
  }
  return null;
}

export interface Question {
  conceptId: string;
  level: number;
  title: string;
  prompt: string;
  /** The true answer, as a number. */
  answer: number;
  answerText: string;
  steps: string[];
}

/** One question at a level, made from a seed. The same seed gives the same question. */
export function makeQuestion(concept: Concept, level: number, seed: number): Question {
  const rule = concept.levels[level - 1];
  const env = sampleEnv(rule, createRng(seed));
  const answer = evaluate(rule.answer, env);
  const withAnswer = { ...env, answer };
  return {
    conceptId: concept.id,
    level,
    title: concept.title,
    prompt: render(rule.prompt, env),
    answer,
    answerText: render("{answer}", withAnswer),
    steps: rule.steps.map((s) => render(s, withAnswer)),
  };
}

/** Reads what someone typed: "12", "-3", "0,5", "0.5", "3/4". Null when it is not a number. */
export function parseTyped(input: string): number | null {
  const t = input.trim().replace(/\s+/g, "");
  if (!t) return null;
  const fraction = /^(-?\d+)\/(\d+)$/.exec(t);
  if (fraction) {
    const d = Number(fraction[2]);
    return d === 0 ? null : Number(fraction[1]) / d;
  }
  // "1,200" is a thousand two hundred; "0,5" is a half.
  const thousands = /^-?\d{1,3}(,\d{3})+$/.test(t);
  const normal = thousands ? t.replace(/,/g, "") : /^-?\d*[.,]?\d+$|^-?\d+[.,]?$/.test(t) ? t.replace(",", ".") : null;
  if (!normal) return null;
  const n = Number(normal);
  return Number.isFinite(n) ? n : null;
}

export function isRight(input: string, answer: number): boolean {
  const typed = parseTyped(input);
  return typed !== null && Math.abs(typed - answer) < 1e-6;
}
