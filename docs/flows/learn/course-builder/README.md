# Course Builder

## Summary

Course Builder teaches a topic one chapter at a time. The person gives a topic, a level and a style. The app writes an outline of five to eight chapters and the prerequisites, then writes chapter 1. For each later chapter the person presses "Write chapter {n}", optionally after saying what they expect in it. The outline can be edited at any time without a new AI call: chapters can be added, renamed, moved, removed, skipped, or read out of order. A chapter that has been read is locked, so its text is never lost. The result can be copied or downloaded as Markdown.

The browser tab title is "Course Builder | Learning". The page heading is "Course Builder". The description on the page is "Learn a topic properly, one short chapter at a time. Shape the outline, then say what you want each chapter to cover."

Glossary used in this app:

- **Outline:** the list of chapter titles. It holds five to eight chapters from the model, up to twelve after the person adds their own.
- **Chapter:** one short written part of the course: the technical explanation, key terms, and an analogy.
- **Entry:** one outline line with its state. The states are pending (not read yet), skipped, and read. A read entry is locked.
- **Prerequisites ("Before you start"):** what the person should know before the course.

## Where it is reached

- Navigation board: category Learn, section "Learn", as "Course Builder". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/learn/course-builder`, optionally with `?session=<id>` to open a saved session (an id of 1 to 40 letters, digits, dashes or underscores; any other value is ignored). Page file: `webui/src/app/(authenticated)/learn/course-builder/page.tsx`.
- Old address: `/learning/course-builder` and everything under it redirect permanently to `/learn/course-builder` (`webui/next.config.ts`).
- Links in: the Learn category navigation. Other links were not checked.

## Sub-apps, tabs, and modes

This app has no tabs. It is one page with a form, the outline, and the chapters. It is wrapped in the shared session list (`ToolSessions`, tool id `learning.course-builder`, label "course", with a picker). Sessions share this app's design and data.

## Access

- The route is a server component. It reads `session` from the address and renders the client page inside `ToolSessions`. The layout under `learn/` checks identity before the page renders.
- The two server actions (`coursePlanAction`, `courseChapterAction`) run through `toActionResult`. The file read does not call `validateIdentity()` inside them. The Learn layout is the only identity check found. This is an open question, the same as for Key Points.

## Exits and outcomes

- "Start new course" replaces the outline and the chapters. It asks first when any chapter has been read.
- "Download .md" and "Copy Markdown" export the outline and the chapters read so far.
- The page has no link to another app. Chapters do not link out.

## Open questions

- The same identity question as Key Points: whether the Learn layout check covers the action calls was not traced.
- The session list's wording was not read.
- The result's chapter count and the limit on the number of chapters are enforced in the UI and in the chapter request schema; whether any other path can add more was not checked.
- Layout at phone widths was not run in a browser.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI calls.
- [flow.md](flow.md): the page, its steps, and its on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Key Points](../key-points/README.md), [Study Plan](../study-plan/README.md), [Adaptive Tutor](../adaptive-tutor/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).
