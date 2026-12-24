// src/features/learning/topic-suggestions/lib/handoffs.ts
/** Links that carry a topic name from one "what to study" tool to the next. Pure and client-safe. */

const trim = (topic: string) => encodeURIComponent(topic.trim().slice(0, 200));

/** Subtopics: break the topic into pieces to study. */
export const breakDownHref = (topic: string) => `/learning/topic-suggestions?tool=subtopics&topic=${trim(topic)}`;

/** 80/20 Topics: find the few parts of the topic that matter most. */
export const paretoHref = (topic: string) => `/learning/pareto-topics/new?field=${trim(topic)}`;

/** Topic of the Day: study a small piece of the topic each day. */
export const dailyHref = (topic: string) => `/learning/topic-of-the-day?add=${encodeURIComponent(topic.trim().slice(0, 100))}`;
