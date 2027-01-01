# Course Builder: architecture

## The parts

Page (`webui/src/app/(authenticated)/learn/course-builder/page.tsx`): a server component. It validates the `session` query value (`^[A-Za-z0-9_-]{1,40}$`), sets the metadata and the page title, and renders the client page inside the shared session list with the tool id `learning.course-builder` (label "course", picker on, and the valid session id if any).

Client page (`webui/src/features/learning/course-builder/components/CourseBuilderPage.tsx`): the form, the plan and chapter steps, the outline edits, and the empty state with a sample outline. It keeps the busy state and the error in state.

Result (`components/CourseResult.tsx`): the "Up next" card (the next chapter, the optional note, "Write chapter {n}", "Skip this chapter"), the outline card (with its show and edit toggles), the prerequisites, the export buttons, and the chapter list (one disclosure per chapter).

Server actions (`webui/src/features/learning/course-builder/actions/course.ts`, `"use server"`):

- `coursePlanAction`: writes the outline and prerequisites. Light-tier model call. Nothing is saved on the server.
- `courseChapterAction`: writes one chapter, given the whole outline, the chapter's index and the learner's note. Default-tier model call.

Libraries (`webui/src/features/learning/course-builder/lib/`):

- `course-state.ts`: pure functions for the entries: read from the saved shape, rename, move, add, remove, skip, mark read, and find the first pending entry. It keeps the saved `outline` and `chapters` in step with `entries`.
- `course-markdown.ts`: builds the Markdown text and the download file name.
- `tool-id.ts`: the session tool id (`COURSE_BUILDER_TOOL_ID`).
- Tests: `course-state.test.ts`, `course-markdown.test.ts`, `request-rules.test.ts`.

Shared explainer parts (`webui/src/features/learning/explainer/`): the prompts (`JOURNEY_PLAN_INSTRUCTIONS`, `JOURNEY_CHAPTER_INSTRUCTIONS`), the output shapes (`journeyPlanOutput`, `journeyChapterOutput`), `runExplainerStep`, `toActionResult`, the option lists, the page shell, the draft status, the form actions, and the field components.

Shared other parts: `features/ai/lib/llm` (`getLlmForCurrentUser`), `lib/random-choice` (`resolveChoice`), `features/sessions/components/tool-sessions` (`trackSessionWork`, `isSessionWorkActive`), and `features/common/components/states` (the empty state).

## Server and browser split, and why it matters

- The server writes nothing. The outline, the chapters and the notes live in the browser (local storage, or the person's session when one is open).
- Each chapter call sends the whole outline, so the model keeps the boundaries and does not repeat other chapters. The call does not send earlier chapter texts.
- Outline edits are local. They never call the model. A chapter that was already read is kept when the outline is edited around it.
- Busy state is shared. While a chapter is being written, the "Write chapter" and "Skip" controls are disabled. If the person comes back to the page while a chapter is still writing, the session lock keeps the busy state on.

## Request paths

Start a course:

```
Browser: "Create Outline & Chapter 1" → (if chapters were read, confirm the replacement) → coursePlanAction(values)
Server:  parse → resolve Random to one style → light-tier model call → return 5 to 8 chapters and prerequisites
Browser: save the outline (all pending) → courseChapterAction for chapter 1 → mark chapter 1 read → show it
```

Write the next chapter:

```
Browser: "Write chapter {n}" → courseChapterAction(topic, level, style, outline, index, note)
Server:  parse → default-tier model call → return the chapter text, key terms and analogy
Browser: mark the entry read with its chapter text; clear the note; show the chapter
```

Read a skipped chapter: the same as above, but the note is not sent and the note draft is kept.

## Connections to other apps

- The Learn category lists it with the other Learn apps. No shared data with other apps was found in the files read.
- The same explainer prompts and shells are used by Key Points, which is a sibling tool.

## AI and external calls

What runs on the server:

- The outline call (light tier): returns five to eight chapter titles and one or more prerequisites. The code refuses an empty outline with "The outline came back empty. Please try again."
- The chapter call (default tier): returns one chapter of about 250 to 450 words, key terms (at least one), and an analogy.

What user data is sent to the model:

- Outline: the topic, the level, and the style (Random is resolved first).
- Chapter: the topic, the level, the style, the full outline (numbered), the chapter's title, and the learner's note (up to 1000 characters).

What comes back: the chapter's technical explanation, its key terms and its analogy. Empty text is refused by the schema.

What the person sees on failure: a red alert in the form area (for a failed outline) or in the chapter area (for a failed chapter), with the server message or "Could not reach the server. Please try again.". The outline and the read chapters stay on screen.

eu-compliance-review applies: the topic, the level, the style and the notes are personal learning data, sent to an AI model. The notices are: "AI-written. Your topic, level, style and chapter requests are sent to an AI model." under the form, and "Sent to an AI model: topic, level, style, the outline and your note." under the "Up next" card.

## Open questions

- The two server actions do not call `validateIdentity()` in the file read (same question as Key Points).
- The chapter call's model tier is the default; the cost and rate limit follow the shared AI call limit, which was not read here.
