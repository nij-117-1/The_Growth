/** Mastery actions. Each returns the whole saved document, so the screen matches the store. */
"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { answerText, changeField, id, NO_AI, openMisses, Problem, readField, run } from "./lib/action-helpers";
import { askQuestion, draftTopics, judge } from "./lib/examiner";
import { applyVerdict, examLevel, findQuote, pickTopic } from "./lib/mastery";
import { updateMastery } from "./lib/store";
import { CONFIDENCE, LIMITS, PROOF_LEVELS, type Confidence, type ExamResult, type Field, type MasteryResponse, type Miss, type Topic } from "./types";

const name = z.string().trim().min(1).max(LIMITS.name);
const title = z.string().trim().min(1).max(LIMITS.title);
const sourceText = z.string().trim().min(20).max(LIMITS.sourceText);

const newTopic = (text: string): Topic => ({ id: randomUUID(), title: text, level: 0, pendingDay: null, lastPassed: null, lastExamined: null });

function addTopics(field: Field, titles: string[]): Field {
  const seen = new Set(field.topics.map((topic) => topic.title.toLowerCase()));
  const added: Topic[] = [];
  for (const raw of titles) {
    const text = raw.trim().slice(0, LIMITS.title);
    if (!text || seen.has(text.toLowerCase())) continue;
    seen.add(text.toLowerCase());
    added.push(newTopic(text));
  }
  return { ...field, topics: [...field.topics, ...added].slice(0, LIMITS.topics) };
}

export async function addFieldAction(input: string): Promise<MasteryResponse> {
  return run(async (username) => {
    const field: Field = { id: randomUUID(), name: name.parse(input), topics: [], sources: [], misses: [], exam: null, last: null, room: null, report: null };
    const doc = await updateMastery(username, (current) => {
      if (current.fields.length >= LIMITS.fields) throw new Problem(`You can keep ${LIMITS.fields} fields. Remove one first.`);
      return { activeId: field.id, fields: [...current.fields, field] };
    });
    return { ok: true, doc };
  });
}

export async function selectFieldAction(fieldId: string): Promise<MasteryResponse> {
  return run((username) => changeField(username, id.parse(fieldId), (field) => field));
}

export async function removeFieldAction(fieldId: string): Promise<MasteryResponse> {
  return run(async (username) => {
    const target = id.parse(fieldId);
    const doc = await updateMastery(username, (current) => {
      const fields = current.fields.filter((field) => field.id !== target);
      return { activeId: fields[0]?.id ?? "", fields };
    });
    return { ok: true, doc };
  });
}

export async function draftTopicsAction(fieldId: string): Promise<MasteryResponse> {
  return run(async (username) => {
    const field = await readField(username, fieldId);
    const titles = await draftTopics(field);
    if (!titles?.length) return { ok: false, error: NO_AI };
    return changeField(username, field.id, (current) => addTopics(current, titles));
  });
}

export async function addTopicAction(fieldId: string, input: string): Promise<MasteryResponse> {
  return run((username) => {
    const text = title.parse(input);
    return changeField(username, id.parse(fieldId), (field) => {
      if (field.topics.length >= LIMITS.topics) throw new Problem("This field has the most topics it can hold.");
      return addTopics(field, [text]);
    });
  });
}

export async function removeTopicAction(fieldId: string, topicId: string): Promise<MasteryResponse> {
  return run((username) => {
    const target = id.parse(topicId);
    return changeField(username, id.parse(fieldId), (field) => ({
      ...field,
      topics: field.topics.filter((topic) => topic.id !== target),
      misses: field.misses.filter((miss) => miss.topicId !== target),
      exam: field.exam?.topicId === target ? null : field.exam,
      last: field.last?.topicId === target ? null : field.last,
      room: field.room?.topicId === target ? null : field.room,
      report: field.report?.topicId === target ? null : field.report,
    }));
  });
}

export async function addSourceAction(fieldId: string, sourceTitle: string, text: string): Promise<MasteryResponse> {
  return run((username) => {
    const source = { id: randomUUID(), title: title.parse(sourceTitle), text: sourceText.parse(text) };
    return changeField(username, id.parse(fieldId), (field) => {
      if (field.sources.length >= LIMITS.sources) throw new Problem(`You can keep ${LIMITS.sources} sources. Remove one first.`);
      return { ...field, sources: [...field.sources, source] };
    });
  });
}

export async function removeSourceAction(fieldId: string, sourceId: string): Promise<MasteryResponse> {
  return run((username) => {
    const target = id.parse(sourceId);
    return changeField(username, id.parse(fieldId), (field) => ({ ...field, sources: field.sources.filter((source) => source.id !== target) }));
  });
}

/** Starts an exam on the chosen topic, or on the weakest one. */
export async function startExamAction(fieldId: string, topicId: string | null): Promise<MasteryResponse> {
  return run(async (username) => {
    const field = await readField(username, fieldId);
    const today = dateKey(new Date());
    const topic = topicId ? field.topics.find((item) => item.id === topicId) : pickTopic(field.topics, field.misses, today);
    if (!topic) return { ok: false, error: "Add a topic first." };
    const { level, recheck } = examLevel(topic, today);
    const question = await askQuestion(field, topic, level, openMisses(field, topic.id), []);
    if (!question) return { ok: false, error: NO_AI };
    return changeField(username, field.id, (current) => ({
      ...current,
      exam: { id: randomUUID(), topicId: topic.id, level, recheck, turns: [{ question, answer: "" }] },
      last: null,
    }));
  });
}

/** Saves one answer. It returns a follow-up question, or the verdict after the last one. */
export async function answerAction(fieldId: string, examId: string, turn: number, input: string, confidence: Confidence | null): Promise<MasteryResponse> {
  return run(async (username) => {
    const text = answerText.parse(input);
    const field = await readField(username, fieldId);
    const exam = field.exam;
    const stale = "This exam changed in another tab. Reload the page.";
    if (!exam || exam.id !== examId || exam.turns.length !== turn) return { ok: false, error: stale };
    const topic = field.topics.find((item) => item.id === exam.topicId);
    if (!topic) return { ok: false, error: stale };
    const turns = exam.turns.map((item, i) => (i === turn - 1 ? { ...item, answer: text } : item));
    const open = openMisses(field, topic.id);
    const stillOpen = (current: Field) => current.exam?.id === exam.id && current.exam.turns.length === turn;

    if (turn < PROOF_LEVELS[exam.level - 1].turns) {
      const question = await askQuestion(field, topic, exam.level, open, turns);
      if (!question) return { ok: false, error: NO_AI };
      return changeField(username, field.id, (current) => {
        if (!stillOpen(current)) throw new Problem(stale);
        return { ...current, exam: { ...exam, turns: [...turns, { question, answer: "" }] } };
      });
    }

    const sure = z.enum(CONFIDENCE).parse(confidence);
    const data = await judge(field, topic, { ...exam, turns }, open, sure);
    if (!data) return { ok: false, error: NO_AI };
    const today = dateKey(new Date());
    const clip = (value: string) => value.trim().slice(0, LIMITS.text);

    const response = await changeField(username, field.id, (current) => {
      const before = current.topics.find((item) => item.id === topic.id);
      if (!stillOpen(current) || !before) throw new Problem(stale);
      const moved = applyVerdict(before, data.verdict, exam.recheck, today);
      const added: Miss[] = data.misses
        .filter((miss) => miss.wrong.trim() && miss.right.trim())
        .slice(0, 3)
        .map((miss) => ({ id: randomUUID(), topicId: topic.id, wrong: clip(miss.wrong), right: clip(miss.right), sure: sure === "sure", day: today, fixedDay: null }));
      const fixedIds = open.filter((_, i) => data.fixed.includes(`M${i + 1}`)).map((miss) => miss.id);
      const result: ExamResult = {
        examId: exam.id,
        topicId: topic.id,
        level: exam.level,
        verdict: data.verdict,
        confidence: sure,
        wentWell: clip(data.wentWell),
        gaps: clip(data.gaps),
        modelAnswer: clip(data.modelAnswer),
        source: findQuote(current.sources, data.sourceQuote),
        note: moved.note,
        before,
        missIds: added.map((miss) => miss.id),
        fixedIds,
        disputed: false,
      };
      return {
        ...current,
        topics: current.topics.map((item) => (item.id === topic.id ? moved.topic : item)),
        misses: [...added, ...current.misses.map((miss) => (fixedIds.includes(miss.id) ? { ...miss, fixedDay: today } : miss))].slice(0, LIMITS.misses),
        exam: null,
        last: result,
      };
    });
    await recordActivity(username, [
      { key: `path:mastery:${exam.id}`, day: today, at: new Date().toISOString(), source: "path", area: "knowledge", proof: "session", label: "Mastery exam" },
    ]);
    return response;
  });
}

export async function cancelExamAction(fieldId: string): Promise<MasteryResponse> {
  return run((username) => changeField(username, id.parse(fieldId), (field) => ({ ...field, exam: null, last: null })));
}

/** The person says the AI got it wrong: the topic and the mistake book go back to how they were. */
export async function disputeAction(fieldId: string, examId: string): Promise<MasteryResponse> {
  return run(async (username) => {
    const fid = id.parse(fieldId);
    // The exam was counted in the activity log when it finished. Take that back, but only if this dispute really changes it.
    const before = await readField(username, fid);
    const counted = before.last?.examId === examId && !before.last.disputed;
    const response = await changeField(username, fid, (field) => {
      const last = field.last;
      if (!last || last.examId !== examId || last.disputed) return field;
      return {
        ...field,
        topics: field.topics.map((topic) => (topic.id === last.topicId ? last.before : topic)),
        misses: field.misses
          .filter((miss) => !last.missIds.includes(miss.id))
          .map((miss) => (last.fixedIds.includes(miss.id) ? { ...miss, fixedDay: null } : miss)),
        last: { ...last, disputed: true },
      };
    });
    if (counted) await removeActivity(username, [`path:mastery:${examId}`]);
    return response;
  });
}

export async function removeMissAction(fieldId: string, missId: string): Promise<MasteryResponse> {
  return run((username) => {
    const target = id.parse(missId);
    return changeField(username, id.parse(fieldId), (field) => ({ ...field, misses: field.misses.filter((miss) => miss.id !== target) }));
  });
}
