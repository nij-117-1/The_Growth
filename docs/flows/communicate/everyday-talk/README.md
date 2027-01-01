# Everyday Conversations

## Summary

Everyday Conversations lets a person try the words for a real conversation before having it. The person picks who they are talking to (a partner, a manager, a neighbour, and so on), describes what the talk is about, and writes their opening words. The AI plays the other person. The person and the AI take turns, up to eight of the person's turns. Then the AI coach gives short feedback on the person's lines: what worked, what to try instead, and one sentence they could say. The person can save that feedback to their account, or ask to try the line for real in two days.

The catalogue line is "Try your words with the AI playing the other person."

The page is a Communicate app, but its code lives in the Feel area (`webui/src/features/gym/feel/`). The page title is "Everyday Conversations".

## Where it is reached

- Navigation: the Communicate board, group "Practise" (`webui/src/features/navigation/lib/app-categories.ts`).
- Main URL: `/communicate/everyday-talk`. The route group `(authenticated)` is not in the URL.
- Optional query: `?plan=<id>`. It opens the page with the "What is it about?" box filled from a saved plan (from the Hard conversation planner) and the person set to "Someone else".
- Old address: `/gym/feel/talk` and everything under it redirects permanently to `/communicate/everyday-talk` (`webui/next.config.ts`).
- Page file: `webui/src/app/(authenticated)/communicate/everyday-talk/page.tsx`. Metadata title "Everyday Conversations | Mind Gym".

## Sub-apps, tabs, and modes

This app has no tabs. Its modes are two settings and one feedback option, all on the same page:

- **Practise holding a “no”: they keep pushing** (a checkbox before the first message). Purpose: the other person asks for something, then pushes after each refusal. It changes how the AI plays the other person and how the coach judges the person's lines. It is not a separate app. It shares the same data.
- **Run it again with this line** (after feedback). Purpose: clear the chat and start again on the same scene, with the coach's suggested line as the opening words. It keeps the scene and the person.
- **Start a new conversation** (after feedback). Purpose: clear the chat and the feedback, keep the scene and the person.
- **Plan** (from the feedback): "Try it for real: ask me in two days" saves the suggested line as a follow-up plan, due two days later. It shares the plan store with the Hard conversation planner.

## Access

- The page sits in the `(authenticated)` route group, inside the Communicate layout.
- The page server component calls `validateIdentity()` and reads the saved feedback and plans for that username. The username is never taken from the browser.
- The chat itself is not stored. Every AI action sends the conversation to the server, which calls the model and returns the result.

## Exits and outcomes

- **Save this feedback**: adds the feedback to the person's saved feedback list on the account. The chat is not saved.
- **Try it for real: ask me in two days**: adds a plan with the suggested line, due two days later.
- **Run it again with this line** and **Start a new conversation**: clear the chat (see above).
- **Clear and start over** (during a conversation): clears the chat after a confirm. The scene and the person stay.
- **Outcome**: a daily activity record for each feedback result that has no safety concern. A saved feedback record exists only when the person presses "Save this feedback" (see `data.md`).
- **Safety exit**: when the text suggests danger, the page shows a safety note with helplines. The automatic activity record is not written for that feedback. The save button is not blocked by the safety flag, so the person can still save it.

## Open questions

- In `webui/src/features/gym/feel/actions/talk.ts`, the sign-in check (`validateIdentity`) runs inside a `try` block that returns an error object. A sign-in redirect could therefore be turned into an error message instead of sending the person to sign in. Read from the code only; not run.
- The saved-feedback list falls back to an empty list when the store cannot be read, with no message (`talks.read(username).catch(() => [])` in the page). Not run.
- `webui/src/features/linguistic/everyday/` is a different app, not used by this route. It was not read in this pass.
- Not run here: the phone layout, and the helpline list (its contents are not copied into these docs).

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, and AI calls.
- [flow.md](flow.md): the numbered steps and the page spec.
- [design.md](design.md): layout, patterns, colour roles, and exceptions to the UI rules.
- [data.md](data.md): stored records, fields, and lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Related apps: [Hard conversation](../hard-conversation/README.md) (its plans open here with `?plan=`), and Feel (the page's back link goes to Feel; the code for this page is in the Feel folder).

Architecture of the whole web app: [webui architecture](../../../webui/architecture.md).
