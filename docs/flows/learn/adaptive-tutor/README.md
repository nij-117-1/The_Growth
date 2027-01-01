# Adaptive Tutor

## Summary

Adaptive Tutor gives one explanation of a question, pitched at the level, learning style and situation the person chose. Under the explanation it shows a memory hook and one question for the person to answer. The person can reply to that question, ask for a simpler version, an example or more depth, or mark the lesson "I get it". Every reply is kept as a numbered version in this browser. The app also keeps a library of teaching personas ("prompt templates") that are shared by everyone who uses the app.

The browser tab title is "Adaptive Tutor | Learning". The page heading is "Adaptive Tutor". The description on the page is "Stuck on something? Get it explained at your level, then answer one question to check you understood."

Glossary used in this app:

- **Lesson:** one question and its answer, as a version. A reply under a lesson creates a new version, so one lesson can have several versions.
- **Persona (teaching style, "How the tutor should teach"):** the instruction that tells the model how to teach. Three built-in personas are always offered. Saved templates are added to the list.
- **Memory hook:** one metaphor or picture that helps the person remember the idea. Shown as "Memory hook".
- **Learning style:** one of six styles (for example analogical or step by step), or Random.

## Where it is reached

- Navigation board: category Learn, section "Start here", as "Adaptive Tutor". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/learn/adaptive-tutor`. Page file: `webui/src/app/(authenticated)/learn/adaptive-tutor/page.tsx`.
- Tab addresses: `/learn/adaptive-tutor?tool=prompts` opens the Prompt Templates tab. The navigation registry's alias table (`FOLDED_APPS`) shows the parent for this address.
- Old addresses, from `webui/next.config.ts`:
  - `/learning/tutor` redirects (temporary) to `/learn/adaptive-tutor`.
  - `/learning/tutor/prompts` redirects (temporary) to `/learn/adaptive-tutor?tool=prompts`.
  - `/learning/adaptive-tutor` and everything under it redirect permanently to `/learn/adaptive-tutor`.
- Deep link: `/learn/adaptive-tutor?topic=<text>` fills the question box with the text (up to 200 characters). It does not send the question. When `topic` is present the session list is skipped, and the filled form opens.
- Links in: the Learn category navigation. Other pages that link here were not checked.

## Sub-apps, tabs, and modes

- **Adaptive Tutor** (tab, default): the lesson form and the lesson result. It uses the shared session list (`ToolSessions`, tool id `learning.tutor.adaptive`). Shares the design of the shared explainer shell. Its data is its own (see `data.md`).
- **Prompt Templates** (tab, `?tool=prompts`): create, edit, rename, duplicate and delete saved personas. The templates are shared by all users of the app. Shares the tab strip only.
- Tutor chat is a separate page (`/chat/tutor`, reached from `/learning/tutor-chat`). It is not part of this app and was not read.

## Access

- The route file is a server component that renders a client component. The layout under `learn/` checks identity (`features/identity/lib/auth-guard`) before the page renders.
- Every lesson action (`tutorExplainAction`) calls `validateIdentity()` first. Failures return a plain message.
- Every template action (`getAllPromptsAction`, `savePromptAction`, `renamePromptAction`, `duplicatePromptAction`, `deletePromptAction`) calls `validateIdentity()` first. The templates themselves are not scoped to a person: any signed-in user can change or delete any template.
- Lesson versions are kept in this browser's local storage under `learning.tutor.responses.v1`. Anyone using that browser profile can see them. The form draft is kept either on this device or in the person's account, as the status line says ("Saved to your account" or "Saved on this device only"; see `DraftStatus.tsx`).

## Exits and outcomes

- "Ask a new question" (phone button, and on desktop after "I get it") returns to the question box.
- "Explain it to me" starts a lesson. "Stop waiting" (while busy) stops waiting but does not cancel the server work.
- Copy, download and regenerate actions on a lesson (from the shared result actions, labels not all read).
- Saved templates can be chosen from the dropdown in the form's "More options" area. The dropdown groups them under "Built-in" and "Saved templates". Choosing one fills "How the tutor should teach". Nothing is sent until "Explain it to me".
- The Prompt Templates tab's "Saved" list has "Edit", "Duplicate" and "Delete" for each template.

## Open questions

- The session picker (the shared `ToolSessions` list) has its own wording; it is not listed here.
- The shared result actions (copy, download, regenerate labels) and the shared explainer shell strings were not all read.
- The memory use of the version list is not limited in code that was read; the limit, if any, was not found.
- Layout at phone widths was not run in a browser.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI call.
- [flow.md](flow.md): the two tabs, their steps, and their on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Study Plan](../study-plan/README.md), [Key Points](../key-points/README.md), [Maps & Skills](../maps-and-skills/README.md), [Topic of the Day](../topic-of-the-day/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).
