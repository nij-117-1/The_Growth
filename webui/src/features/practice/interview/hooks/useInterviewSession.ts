// src/features/practice/interview/hooks/useInterviewSession.ts
/**
 * Runs the interview loop: plan the next question (one model call), the candidate answers, the answer is
 * reviewed (one model call), and progress is recomputed locally. The session state lives in localStorage.
 * The candidate answers, reads the review, and asks for the next question. The interview ends on its own
 * when the question limit or the time runs out.
 */
"use client";

import { useCallback, useRef, useState } from "react";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { planQuestionAction, reviewAnswerAction, type InterviewActionResult } from "../actions";
import { computeProgress } from "../lib/progress";
import type { InterviewSessionState, InterviewSetupValues, SessionHistoryEntry } from "../types";

// v2: the flow moved from four calls per question to two, so older saved sessions are not reloaded.
const SESSION_KEY = "practice.interview.session.v2";

export type PendingCall = "question" | "review" | null;

export interface StartOptions {
  profileId?: string | null;
  /** Weak areas to lean on in the questions, passed to the planner as a direction. */
  focus?: string | null;
}

function unwrap<T>(result: InterviewActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

function remainingMinutes(setup: InterviewSetupValues, startedAt: string): number {
  const elapsedMs = Date.now() - new Date(startedAt).getTime();
  const elapsedMin = Number.isFinite(elapsedMs) ? Math.floor(elapsedMs / 60_000) : 0;
  return Math.max(0, setup.duration_minutes - elapsedMin);
}

export function useInterviewSession() {
  const session = usePersistedState<InterviewSessionState | null>({
    key: SESSION_KEY,
    initialValue: null,
  });
  const [pending, setPending] = useState<PendingCall>(null);
  const [error, setError] = useState<string | null>(null);

  const state = session.value;
  const isPending = pending !== null;

  const update = useCallback(
    (patch: Partial<InterviewSessionState> | ((prev: InterviewSessionState) => InterviewSessionState)) => {
      session.setValue((prev) => {
        if (!prev) return prev;
        return typeof patch === "function" ? patch(prev) : { ...prev, ...patch };
      });
    },
    [session]
  );

  // Each call gets a token. Stop (cancel) and reset bump it, so a response that arrives later is dropped
  // and never written into the saved interview.
  const runToken = useRef(0);

  const run = useCallback(async <T,>(call: PendingCall, task: () => Promise<T>): Promise<T | null> => {
    const token = ++runToken.current;
    setError(null);
    setPending(call);
    try {
      const value = await task();
      return token === runToken.current ? value : null;
    } catch (err) {
      if (token === runToken.current) {
        setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      }
      return null;
    } finally {
      if (token === runToken.current) setPending(null);
    }
  }, []);

  /** Stops waiting for the call in flight. The server may still finish, but its result is not shown or saved. */
  const cancel = useCallback(() => {
    runToken.current += 1;
    setPending(null);
  }, []);

  /**
   * Plans the next move and writes its question in one call. When the question limit or the time is
   * reached, the interview ends here without a call. A failed call keeps the previous question.
   */
  const plan = useCallback(
    async (current: InterviewSessionState, direction?: string) => {
      const remaining = remainingMinutes(current.setup, current.started_at);
      if (current.questions_asked >= current.setup.max_questions || remaining <= 0) {
        update({
          stage: "report",
          current_question: null,
          time_remaining_minutes: remaining,
          ended_at: new Date().toISOString(),
        });
        return;
      }
      const response = await run("question", async () =>
        unwrap(await planQuestionAction({
          setup: current.setup,
          session_history: current.session_history,
          progress_state: current.progress_state,
          all_questions_asked: current.all_questions_asked,
          questions_asked: current.questions_asked,
          max_questions: current.setup.max_questions,
          time_remaining_minutes: remaining,
          direction: direction ?? current.focus ?? undefined,
        }))
      );
      if (!response) return;
      update({
        current_question: response,
        current_answer: "",
        latest_review: null,
        stage: "question",
        time_remaining_minutes: remaining,
      });
    },
    [run, update]
  );

  /** Reviews the candidate's answer and records it in the history. */
  const review = useCallback(
    async (current: InterviewSessionState, answer: string) => {
      const question = current.current_question;
      if (!question) return;
      const response = await run("review", async () =>
        unwrap(
          await reviewAnswerAction({
            question: question.question,
            candidate_answer: answer,
            position_level: current.setup.position_level,
            question_type: question.question_type,
            difficulty: question.difficulty,
            expected_keywords: question.expected_keywords,
            evaluation_criteria: question.evaluation_criteria,
            red_flags: question.red_flags,
            sample_strong_answer: question.sample_strong_answer,
            sample_weak_answer: question.sample_weak_answer,
          }),
        ),
      );
      if (!response) return;
      const entry: SessionHistoryEntry = {
        question: question.question,
        answer,
        topic: question.topic,
        question_type: question.question_type,
        difficulty: question.difficulty,
        review: response,
      };
      update((prev) => {
        const history = [...prev.session_history];
        const index = history.findIndex((item) => item.question === entry.question);
        if (index >= 0) history[index] = entry;
        else history.push(entry);
        const all_questions_asked = prev.all_questions_asked.includes(entry.question)
          ? prev.all_questions_asked
          : [...prev.all_questions_asked, entry.question];
        const computed = computeProgress(history);
        return {
          ...prev,
          latest_review: response,
          current_answer: answer,
          session_history: history,
          all_questions_asked,
          progress_state: computed.updated_profile,
          performance_trend: computed.performance_trend,
          stage: "review",
        };
      });
    },
    [run, update]
  );

  /** Starts a fresh session from the setup form and plans the first question. */
  const start = useCallback(
    async (setup: InterviewSetupValues, options: StartOptions = {}) => {
      const initial: InterviewSessionState = {
        setup,
        stage: "question",
        session_history: [],
        all_questions_asked: [],
        progress_state: {},
        latest_review: null,
        current_answer: "",
        current_question: null,
        performance_trend: "stable",
        questions_asked: 0,
        time_remaining_minutes: setup.duration_minutes,
        progress_snapshot: null,
        started_at: new Date().toISOString(),
        profile_id: options.profileId ?? null,
        focus: options.focus ?? null,
      };
      session.setValue(initial);
      await plan(initial);
    },
    [plan, session]
  );

  /** Keeps the half-typed answer in the saved session, so a reload does not lose it. */
  const setAnswer = useCallback((answer: string) => update({ current_answer: answer }), [update]);

  const submitAnswer = useCallback(
    (answer: string) => {
      if (!state) return;
      update({ current_answer: answer });
      void review({ ...state, current_answer: answer }, answer);
    },
    [review, state, update]
  );

  /** Moves to the next question: the planner runs next, or the interview ends at the limit. */
  const nextQuestion = useCallback(() => {
    if (!state) return;
    const next: InterviewSessionState = {
      ...state,
      stage: "question",
      questions_asked: state.questions_asked + 1,
      current_question: null,
      current_answer: "",
      latest_review: null,
      progress_snapshot: null,
    };
    session.setValue(next);
    void plan(next);
  }, [plan, session, state]);

  /** Plans the question again. The optional note steers the new one. Also used to retry a failed plan. */
  const regenerateQuestion = useCallback(
    (direction?: string) => {
      if (state) void plan(state, direction);
    },
    [plan, state]
  );

  /** Links a finished interview to a profile saved afterwards, so the report records it there. */
  const attachProfile = useCallback((profileId: string) => update({ profile_id: profileId }), [update]);

  const reset = useCallback(() => {
    runToken.current += 1;
    setError(null);
    setPending(null);
    session.clear();
  }, [session]);

  /** Ends early with a report. With nothing answered there is nothing to report, so it just closes. */
  const endInterview = useCallback(() => {
    if (!state?.session_history.length) {
      reset();
      return;
    }
    runToken.current += 1;
    setPending(null);
    setError(null);
    update({ stage: "report", ended_at: new Date().toISOString() });
  }, [reset, state, update]);

  return {
    state,
    pending,
    isPending,
    error,
    cancel,
    start,
    setAnswer,
    submitAnswer,
    nextQuestion,
    regenerateQuestion,
    attachProfile,
    endInterview,
    reset,
  };
}
