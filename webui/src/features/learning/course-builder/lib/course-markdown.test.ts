// src/features/learning/course-builder/lib/course-markdown.test.ts
/**
 * Checks for the Course Builder Markdown export and file name. Run from webui/:
 *   node /tmp/opencode/run-test.cjs src/features/learning/course-builder/lib/course-markdown.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCourseMarkdown, courseMarkdownFileName } from "./course-markdown";
import type { CourseEntry, CourseState } from "./course-state";
import type { TutorialChapter } from "@/features/learning/explainer/types";

const chapter = (overrides: Partial<TutorialChapter> = {}): TutorialChapter =>
  ({
    title: "Ignored",
    learner_request: "",
    technical_explanation: "  A branch is a movable pointer.  ",
    key_terms: ["branch", "commit"],
    mental_model_analogy: " Like a sticky note on a commit. ",
    ...overrides,
  }) as TutorialChapter;

function course(overrides: Partial<CourseState> = {}): CourseState {
  return {
    topic: "Git",
    expertise_level: "beginner",
    explanation_style: "practical",
    outline: [],
    chapters: [],
    prerequisites: [],
    ...overrides,
  };
}

test("happy path: a course with read, skipped and pending chapters exports in outline order", () => {
  const entries: CourseEntry[] = [
    { title: "Branches", status: "read", chapter: chapter({ learner_request: "Show a diagram" }) },
    { title: "Rebase", status: "skipped" },
    { title: "Merge", status: "pending" },
  ];
  const state = course({
    prerequisites: ["A terminal", "Git installed"],
    outline: entries.map((entry) => entry.title),
    chapters: [entries[0].chapter as TutorialChapter],
    entries,
  });

  const md = buildCourseMarkdown(state);

  assert.ok(md.startsWith("# Git\n"));
  assert.match(md, /- Expertise level: beginner\n- Explanation style: practical/);
  assert.match(md, /## Before you start\n\n- A terminal\n- Git installed/);
  assert.match(md, /1\. \[x\] Branches \(read\)\n2\. \[ \] Rebase \(skipped\)\n3\. \[ \] Merge \(not read yet\)/);
  assert.match(md, /## Chapter 1: Branches\n\n_You asked for: Show a diagram_\n\nA branch is a movable pointer\./);
  assert.match(md, /\*\*Key terms:\*\* branch, commit/);
  assert.match(md, /\*\*Analogy:\*\* Like a sticky note on a commit\./);
  assert.match(md, /## Chapter 2: Rebase \(skipped\)\n\n_Skipped\. Not read yet\._/);
  assert.ok(!md.includes("Chapter 3"), "unread chapters appear in the outline only");
  assert.ok(md.endsWith("\n") && !md.endsWith("\n\n"), "one trailing newline");
});

test("empty state: a new course with no reads has the outline and no chapter bodies", () => {
  const md = buildCourseMarkdown(course({ outline: ["Intro", "Next"], entries: [
    { title: "Intro", status: "pending" },
    { title: "Next", status: "pending" },
  ] }));

  assert.match(md, /## Outline\n\n1\. \[ \] Intro \(not read yet\)\n2\. \[ \] Next \(not read yet\)/);
  assert.ok(!md.includes("## Chapter"));
  assert.ok(!md.includes("## Before you start"), "no prerequisites section when there are none");
  assert.ok(!md.includes("Key terms"));
});

test("boundary: a chapter with no key terms and no learner request omits those lines", () => {
  const state = course({
    outline: ["Only"],
    entries: [{ title: "Only", status: "read", chapter: chapter({ key_terms: [], learner_request: "" }) }],
  });
  const md = buildCourseMarkdown(state);

  assert.ok(!md.includes("Key terms"));
  assert.ok(!md.includes("You asked for"));
  assert.match(md, /## Chapter 1: Only\n\nA branch is a movable pointer\.\n\n\*\*Analogy:\*\*/);
});

test("legacy course (outline + chapters only) exports the first N chapters as read", () => {
  const state = course({ outline: ["One", "Two"], chapters: [chapter()] });
  const md = buildCourseMarkdown(state);

  assert.match(md, /1\. \[x\] One \(read\)\n2\. \[ \] Two \(not read yet\)/);
  assert.match(md, /## Chapter 1: One/);
  assert.ok(!md.includes("## Chapter 2"));
});

test("error path: a read entry with no chapter body is not exported as read, and no chapter is invented", () => {
  const state = course({
    outline: ["Broken"],
    entries: [{ title: "Broken", status: "read" }],
  });
  const md = buildCourseMarkdown(state);

  assert.match(md, /1\. \[ \] Broken \(not read yet\)/);
  assert.ok(!md.includes("## Chapter"));
});

test("file name: slugs the topic, and falls back to course.md when nothing is left", () => {
  const cases: Array<[string, string]> = [
    ["Git Rebasing", "git-rebasing.md"],
    ["  FastAPI: Architecture!  ", "fastapi-architecture.md"],
    ["C++ / Rust", "c-rust.md"],
    ["!!!", "course.md"],
    ["", "course.md"],
    ["日本語", "course.md"],
  ];
  for (const [topic, expected] of cases) {
    assert.equal(courseMarkdownFileName(course({ topic })), expected, `topic ${JSON.stringify(topic)}`);
  }
});

test("boundary: a long topic is cut to 60 characters before the extension", () => {
  const name = courseMarkdownFileName(course({ topic: "a".repeat(100) }));
  assert.equal(name, `${"a".repeat(60)}.md`);
});
