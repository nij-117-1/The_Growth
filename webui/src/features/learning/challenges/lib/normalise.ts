// src/features/learning/challenges/lib/normalise.ts
/**
 * Turns raw model output and stored drafts into typed values. Missing or mistyped fields fall
 * back to empty values, so the screen never reads .length or .map on an unchecked field.
 */
import { isRecord, listOf, numberOf, textOf } from "./text";
import { toMinutesSpent } from "./kept";
import type { AnswerCheck, Challenge, ChallengeDraft, ChallengeFormValues, ChallengeResult } from "../types";
import { ANSWER_MAX, clampCount, INSTRUCTIONS_MAX, isChallengeLevel, isChallengeTime, isChallengeType, TOPIC_MAX } from "./validate";

function textList(value: unknown): string[] {
  return listOf(value).map(textOf).filter((item) => item !== "");
}

export function toAnswerCheck(raw: unknown): AnswerCheck | null {
  if (!isRecord(raw)) return null;
  const criteria = listOf(raw.criteria)
    .filter(isRecord)
    .map((item) => ({ criterion: textOf(item.criterion), met: item.met === true, comment: textOf(item.comment) }))
    .filter((item) => item.criterion !== "");
  const summary = textOf(raw.summary);
  if (criteria.length === 0 && summary === "") return null;
  return { criteria, passed: raw.passed === true, summary, nextStep: textOf(raw.nextStep) };
}

export function toChallenge(raw: unknown): Challenge {
  const item = isRecord(raw) ? raw : {};
  return {
    kept: item.kept === true,
    title: textOf(item.title),
    prompt: textOf(item.prompt),
    successCriteria: textList(item.successCriteria),
    hints: textList(item.hints),
    estimatedMinutes: numberOf(item.estimatedMinutes),
    done: item.done === true,
    minutesSpent: toMinutesSpent(item.minutesSpent),
    ...(isChallengeType(item.challengeType) ? { challengeType: item.challengeType } : {}),
    ...(isChallengeLevel(item.skillLevel) ? { skillLevel: item.skillLevel } : {}),
    answer: typeof item.answer === "string" ? item.answer.slice(0, ANSWER_MAX) : "",
    feedback: toAnswerCheck(item.feedback),
  };
}

export function toChallengeResult(raw: unknown): ChallengeResult {
  const record = isRecord(raw) ? raw : {};
  return {
    challenges: listOf(record.challenges).map(toChallenge),
    coachNote: textOf(record.coachNote),
  };
}

export function toChallengeForm(raw: unknown, defaults: ChallengeFormValues): ChallengeFormValues {
  const record = isRecord(raw) ? raw : {};
  return {
    topic: typeof record.topic === "string" ? record.topic.slice(0, TOPIC_MAX) : defaults.topic,
    challengeType: isChallengeType(record.challengeType) ? record.challengeType : defaults.challengeType,
    skillLevel: isChallengeLevel(record.skillLevel) ? record.skillLevel : defaults.skillLevel,
    timeMinutes: isChallengeTime(record.timeMinutes) ? record.timeMinutes : defaults.timeMinutes,
    numChallenges: clampCount(record.numChallenges, defaults.numChallenges),
    instructions:
      typeof record.instructions === "string" ? record.instructions.slice(0, INSTRUCTIONS_MAX) : defaults.instructions,
  };
}

export function toChallengeDraft(raw: unknown, defaults: ChallengeFormValues): ChallengeDraft {
  const record = isRecord(raw) ? raw : {};
  const masterSubjectId = typeof record.masterSubjectId === "string" && record.masterSubjectId ? record.masterSubjectId : undefined;
  return {
    form: toChallengeForm(record.form, defaults),
    result: isRecord(record.result) ? toChallengeResult(record.result) : null,
    ...(masterSubjectId ? { masterSubjectId } : {}),
  };
}
