// src/features/practice/testing-portal/hooks/useMcqSet.ts
/**
 * The browser side of one MCQ set. The server holds the set and the answer key. This hook shows
 * what the server says, sends each answer as it is made, and keeps the test countdown.
 * It offers the same shape as the old local record, so the quiz screen stays the same.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { answerMcq, finishMcqSet, getMcqSet, retryMcq, type McqReveal, type McqSetState } from "../actions/mcqSet";
import type { McqItem } from "../types";
import type { McqSetView, SetOutcome } from "../lib/mcq-rules";
import type { Where } from "../lib/mcq-store";
import type { AnswerRecord } from "../lib/quiz-progress";

export type { McqReveal };

export interface McqSetApi {
  /** The person's answers, by question text. */
  values: Record<string, AnswerRecord>;
  /** The right answers and reasons the person may see, by question text. */
  reveals: Record<string, McqReveal>;
  ready: boolean;
  /** Every question has an answer right now. */
  allAnswered: boolean;
  /** The set has been sent in. */
  finished: boolean;
  outcome: SetOutcome | null;
  /** Test only: milliseconds left on the server clock, or null when there is no clock. */
  remainingMs: number | null;
  error: string | null;
  update: (key: string, patch: Partial<AnswerRecord>) => void;
  updateMany: (entries: [string, Partial<AnswerRecord>][]) => void;
  /** Sends the set in. Practice and test both use it. */
  finish: () => void;
  /** Kept for the quiz's shape. The server keeps the answers, so nothing needs dropping here. */
  retain: (keys: string[]) => void;
}

const toValues = (state: McqSetState, questions: readonly McqItem[]): Record<string, AnswerRecord> => {
  const values: Record<string, AnswerRecord> = {};
  questions.forEach((question, index) => {
    const answer = state.answers[String(index)];
    if (answer) values[question.question_text] = { selected: answer.selected, confidence: answer.confidence };
  });
  return values;
};

const toReveals = (state: McqSetState, questions: readonly McqItem[]): Record<string, McqReveal> => {
  const reveals: Record<string, McqReveal> = {};
  questions.forEach((question, index) => {
    const reveal = state.reveals[String(index)];
    if (reveal) reveals[question.question_text] = reveal;
  });
  return reveals;
};

export function useMcqSet({ where, view }: { where: Where; view: McqSetView | null }): McqSetApi {
  const setId = view?.setId ?? null;
  const questions = view?.questions ?? [];
  const whereKey = `${where.skillId ?? ""}|${where.subskillId ?? ""}`;
  const [state, setState] = useState<McqSetState | null>(null);
  const [values, setValues] = useState<Record<string, AnswerRecord>>({});
  const [reveals, setReveals] = useState<Record<string, McqReveal>>({});
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [offsetMs, setOffsetMs] = useState(0);
  const finishing = useRef(false);

  const indexOf = (key: string) => questions.findIndex((question) => question.question_text === key);

  // Fetches what the server will show. Used at the start, after a failed change, and after a finish.
  const reload = useCallback(async (): Promise<void> => {
    if (!setId) return;
    const result = await getMcqSet({ where, setId });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setState(result.data);
    setValues(toValues(result.data, questions));
    setReveals(toReveals(result.data, questions));
    setOffsetMs(Date.parse(result.data.serverNow) - Date.now());
    setError(null);
    // The question list and the place are read through the set id and the place key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setId, whereKey]);

  useEffect(() => {
    // Starting a new set: forget the old one's answers before the new ones arrive.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(null);
    setValues({});
    setReveals({});
    if (setId) void reload();
  }, [setId, reload]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const finished = state?.status === "submitted";
  const deadline = state?.deadline ?? null;
  const remainingMs = deadline && !finished && state ? Date.parse(deadline) - (now + offsetMs) : null;
  const allAnswered = questions.length > 0 && questions.every((question) => values[question.question_text]?.selected !== undefined);

  const finish = useCallback(async () => {
    if (!setId || finishing.current) return;
    finishing.current = true;
    const result = await finishMcqSet({ where, setId });
    finishing.current = false;
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await reload();
    // The reload above is the source of the outcome, so nothing else is set here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setId, whereKey, reload]);

  // Time is up in a test: the answers so far are sent. The server also ends it on the next answer.
  // The server clock has run out, so the set is sent in. This syncs with the clock, not with React state.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (remainingMs !== null && remainingMs <= 0) void finish();
  }, [remainingMs, finish]);

  // Sends one change to the server. A wrong change is undone by reloading what the server holds.
  const send = useCallback(
    async (key: string, patch: Partial<AnswerRecord>) => {
      if (!setId) return;
      const index = indexOf(key);
      if (index < 0) return;
      if ("selected" in patch && patch.selected === undefined) {
        const retried = await retryMcq({ where, setId, indexes: [index] });
        if (!retried.ok) {
          setError(retried.error);
          await reload();
        }
        return;
      }
      const answered = await answerMcq({ where, setId, index, option: patch.selected, confidence: patch.confidence });
      if (!answered.ok) {
        setError(answered.error);
        await reload();
        return;
      }
      if (answered.data.finished) {
        await reload();
        return;
      }
      if (answered.data.reveal) {
        const reveal = answered.data.reveal;
        setReveals((previous) => ({ ...previous, [key]: reveal }));
      }
    },
    // The question list and the place are read through the set id and the place key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setId, whereKey, reload],
  );

  const update = useCallback(
    (key: string, patch: Partial<AnswerRecord>) => {
      if (!setId || finished || indexOf(key) < 0) return;
      setValues((previous) => ({ ...previous, [key]: { ...previous[key], ...patch } }));
      // Answers are sent as they are made. A confidence alone is sent too.
      void send(key, patch);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setId, finished, questions, send],
  );

  const updateMany = useCallback(
    (entries: [string, Partial<AnswerRecord>][]) => {
      if (!setId || finished) return;
      setValues((previous) => {
        const next = { ...previous };
        for (const [key, patch] of entries) next[key] = { ...next[key], ...patch };
        return next;
      });
      // Clearing many at once is one server step, so "Reset" counts each try again once.
      const clears = entries.filter(([, patch]) => "selected" in patch && patch.selected === undefined);
      const indexes = clears.map(([key]) => indexOf(key)).filter((index) => index >= 0);
      if (indexes.length > 0) {
        void retryMcq({ where, setId, indexes }).then((result) => {
          if (!result.ok) {
            setError(result.error);
            void reload();
          }
        });
      }
      for (const [key, patch] of entries) {
        if (!("selected" in patch && patch.selected === undefined)) void send(key, patch);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setId, finished, questions, send, whereKey, reload],
  );

  return {
    values,
    reveals,
    ready: state !== null,
    allAnswered,
    finished,
    outcome: state?.outcome ?? null,
    remainingMs,
    error,
    update,
    updateMany,
    finish: () => void finish(),
    retain: () => undefined,
  };
}

/** The questions with their answers filled in where the server has revealed them. */
export function withReveals(questions: readonly McqItem[], reveals: Record<string, McqReveal>): McqItem[] {
  return questions.map((question) => {
    const reveal = reveals[question.question_text];
    return reveal ? { ...question, correct_answer: reveal.correct_answer, explanation: reveal.explanation } : question;
  });
}

/** Whether the person may still change an answer, and whether the card should show feedback. */
export function answerRules(mode: "practice" | "test", finished: boolean, answered: boolean) {
  return {
    reveal: finished || (mode === "practice" && answered),
    changeable: !finished && (mode === "test" || !answered),
    practiceActions: mode === "practice" && !finished,
  };
}
