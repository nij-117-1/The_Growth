// src/features/learning/topic-of-the-day/lib/progress.test.ts
// Run from webui/: node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/topic-of-the-day/lib/progress.test.ts')"
import assert from "node:assert/strict";
import type { SavedTopic, TopicLibrary } from "../types";
import { newestFirst, shiftDate, streakLabel, studiedDates, studyProgress } from "./progress";

function topic(id: string, date: string, doneAt?: number, createdAt = 0): SavedTopic {
  return {
    id,
    broadId: "b",
    date,
    title: id,
    focus: "",
    createdAt,
    whyItMatters: "",
    keyIdeas: [],
    explanation: "",
    workedExample: "",
    starterQuestion: "",
    tryToday: "",
    ...(doneAt !== undefined ? { doneAt } : {}),
  };
}

function library(topics: SavedTopic[]): TopicLibrary {
  return { broadTopics: [{ id: "b", name: "Biology" }], topics };
}

const TODAY = "2026-12-30";

// Dates move by whole days and cross month and year ends.
assert.equal(shiftDate("2026-12-30", -1), "2026-12-29");
assert.equal(shiftDate("2027-01-01", -1), "2026-12-31");
assert.equal(shiftDate("2026-03-01", -1), "2026-02-28");

// A day is studied when a topic dated that day is marked done. Open topics do not count.
{
  const dates = studiedDates(library([topic("a", TODAY, 1), topic("b", "2026-12-29"), topic("c", "2026-12-28", 2)]));
  assert.deepEqual([...dates].sort(), ["2026-12-28", TODAY]);
}

// The window is seven days ending today, oldest first, and only today is flagged.
{
  const progress = studyProgress(library([]), TODAY);
  assert.equal(progress.days.length, 7);
  assert.equal(progress.days[0].date, "2026-12-24");
  assert.equal(progress.days[6].date, TODAY);
  assert.equal(progress.days[6].isToday, true);
  assert.equal(progress.days.filter((day) => day.isToday).length, 1);
  assert.equal(progress.days[6].weekday, "Wed");
  assert.equal(progress.streak, 0);
  assert.equal(progress.studiedInWindow, 0);
}

// Today and the two days before it studied: streak 3, three of seven in the window.
{
  const lib = library([topic("t", TODAY, 1), topic("y", "2026-12-29", 2), topic("d", "2026-12-28", 3), topic("old", "2026-12-20", 4)]);
  const progress = studyProgress(lib, TODAY);
  assert.equal(progress.streak, 3);
  assert.equal(progress.studiedInWindow, 3);
  assert.equal(progress.days.find((day) => day.date === "2026-12-20"), undefined);
}

// Today not studied yet: the run from yesterday still counts, so the streak is not reset.
{
  const lib = library([topic("y", "2026-12-29", 2), topic("d", "2026-12-28", 3)]);
  assert.equal(studyProgress(lib, TODAY).streak, 2);
}

// A gap breaks the run: only the days after the gap count.
{
  const lib = library([topic("t", TODAY, 1), topic("gap", "2026-12-27", 2), topic("y", "2026-12-26", 3)]);
  assert.equal(studyProgress(lib, TODAY).streak, 1);
}

// Newest study day first; the same day ordered by when it was made.
{
  const sorted = newestFirst([topic("old", "2026-12-20", undefined, 5), topic("a", TODAY, undefined, 1), topic("b", TODAY, undefined, 9)]);
  assert.deepEqual(sorted.map((item) => item.id), ["b", "a", "old"]);
}

// Plain labels for the strip summary.
assert.equal(streakLabel(0), "No studied days in a row yet");
assert.equal(streakLabel(1), "1 day in a row");
assert.equal(streakLabel(4), "4 days in a row");

console.log("progress.test.ts: all assertions passed");
