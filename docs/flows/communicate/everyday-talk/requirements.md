# Everyday Conversations: requirements

Status meanings: **Built** (the code does it), **Partial** (the code does part of it), **Not built** (asked for but missing), **Unknown** (the code exists but was not run or fully traced here).

## Functional requirements

- **everyday-talk-FR-01**: The person chooses who they are talking to from twelve people, or "Someone else".
  - Status: Built.
  - Acceptance: the chips show "Partner", "Parent", "Friend", "Colleague", "Brother or sister", "Child", "Grandparent", "Manager", "Neighbour", "Teacher", "Housemate", "Someone else"; the selected one is filled.
  - Source: `webui/src/features/gym/feel/components/Talk.tsx`; `webui/src/features/gym/feel/types.ts` (`PEOPLE`).

- **everyday-talk-FR-02**: The person describes what the talk is about (up to 600 characters) and writes their opening words, and the conversation cannot start until both have text.
  - Status: Built.
  - Acceptance: with the opening words empty, "Start conversation" is disabled and the hint "To start, add your opening words." is shown.
  - Source: `webui/src/features/gym/feel/lib/talk-flow.ts` (`canStart`, `startHint`); `Talk.tsx`.

- **everyday-talk-FR-03**: "Use the example" fills the situation box with the example for the chosen person and sends nothing.
  - Status: Built.
  - Acceptance: press it; the box shows the person's example; no reply appears.
  - Source: `Talk.tsx` (`setSituation(who.example)`).

- **everyday-talk-FR-04**: The AI plays the other person and replies in one to three sentences, in character.
  - Status: Built.
  - Acceptance: after a line, one reply appears, labelled "<person> (AI)".
  - Source: `webui/src/features/gym/feel/actions/talk.ts` (`replyAction`); `Talk.tsx`.

- **everyday-talk-FR-05**: With "Practise holding a “no”: they keep pushing" ticked, the other person asks for something and pushes after refusals.
  - Status: Built.
  - Acceptance: with the box ticked, the reply instructions ask for the push; the coach judges whether the "no" stayed clear, calm and kind.
  - Source: `talk.ts` (`replyAction` `manner`, `talkFeedbackAction` prefix).

- **everyday-talk-FR-06**: The person can have up to eight turns, shown as "Turn n of 8"; after the eighth, the reply box is hidden and "Finish and get feedback" is the filled action.
  - Status: Built.
  - Acceptance: send eight lines; the note "That is all 8 turns. Finish to get your feedback." appears and the reply box is hidden.
  - Source: `Talk.tsx` (`progress`, `full`); `webui/src/features/gym/feel/lib/talk-flow.ts` (`turnProgress`); `types.ts` (`TALK_LIMITS`).

- **everyday-talk-FR-07**: A person's message over 800 characters is refused with "Keep each message under 800 characters.".
  - Status: Built.
  - Acceptance: paste 801 characters and send; the message appears in the error box and the text is not sent.
  - Source: `talk.ts` (`ask`, the message check); `types.ts` (`talkSchema`).

- **everyday-talk-FR-08**: The feedback gives what worked, one thing to try instead, and one sentence to say, with the label "AI feedback" and "can be wrong".
  - Status: Built.
  - Acceptance: after "Finish and get feedback", the section shows "What worked", "Try instead", "You could say", and the heading "AI feedback".
  - Source: `talk.ts` (`feedbackSchema`, `talkFeedbackAction`); `Talk.tsx`.

- **everyday-talk-FR-09**: The person can save the feedback to their account, and it is not the chat.
  - Status: Built.
  - Acceptance: press "Save this feedback"; the button shows "Feedback saved"; the saved list gains one item with the "who" label and the date.
  - Source: `Talk.tsx` (`keep`); `webui/src/features/people/actions.ts` (`saveTalkAction`); `webui/src/features/people/components/SavedTalks.tsx`.

- **everyday-talk-FR-10**: The person can delete saved feedback, with two presses.
  - Status: Built.
  - Acceptance: the first press shows "Tap again to delete"; the second removes the item.
  - Source: `webui/src/features/people/components/SavedTalks.tsx`; `TwoTapDelete.tsx`; `people/actions.ts` (`deleteTalkAction`).

- **everyday-talk-FR-11**: "Try it for real: ask me in two days" saves the suggested line as a plan, due two days later, in the same plan list the Hard conversation planner uses.
  - Status: Built.
  - Acceptance: press it; the button shows "I will ask in two days"; the plan list gains one plan with the follow-up day two days on.
  - Source: `Talk.tsx` (`tryIt`); `people/actions.ts` (`planTryAction`, `savePlanAction`); `people/lib/model.ts` (`planSchema`, `isDue`).

- **everyday-talk-FR-12**: "Run it again with this line" clears the chat and puts the suggested line in the reply box, without sending it.
  - Status: Built.
  - Acceptance: the reply box shows the suggestion, the message list is empty, and nothing has been sent.
  - Source: `Talk.tsx` (`runAgain`).

- **everyday-talk-FR-13**: "Clear and start over" asks first, with the text "Clear this conversation? Its messages are lost, and any feedback you have not saved."
  - Status: Built.
  - Acceptance: press it; the confirm appears; "Keep it" changes nothing.
  - Source: `Talk.tsx` (`confirmClear`, `restart`).

- **everyday-talk-FR-14**: A plan opens the page with its "about" text filled in.
  - Status: Built.
  - Acceptance: open `/communicate/everyday-talk?plan=<id>` for a saved plan; the "What is it about?" box shows the plan's text (up to 600 characters) and "Someone else" is selected.
  - Source: `webui/src/app/(authenticated)/communicate/everyday-talk/page.tsx`.

- **everyday-talk-FR-15**: When the text suggests danger, a safety note with helplines is shown, and the coach asks the person to contact local emergency services or a trusted person. The automatic activity record is not written.
  - Status: Built (the local check is a short word list and misses things; the screen says so through the footer note).
  - Acceptance: type a line with a danger phrase from the list in `lib/safety.ts`; the safety note appears. No activity record is written for that feedback.
  - Source: `webui/src/features/gym/feel/lib/safety.ts`; `components/SafetyNote.tsx`; `actions/talk.ts` (`safetyConcern`, the activity check).

- **everyday-talk-FR-16**: The chat is not saved anywhere, and leaving the page clears it.
  - Status: Built.
  - Acceptance: send a line, leave the page, come back; the chat is empty.
  - Source: `Talk.tsx` (`PracticeLine` footer text); `webui/src/features/gym/feel/actions/talk.ts` (header comment).

- **everyday-talk-FR-17**: Every model call checks the signed-in person first.
  - Status: Partial (the check is inside `ask`, in a `try` block that can turn a redirect into an error message; see the open questions in `README.md`).
  - Acceptance: with no session, the page sends the person to sign in, and no model call is made.
  - Source: `webui/src/features/gym/feel/actions/talk.ts` (`ask`).

## Non-functional requirements

- **everyday-talk-NFR-01 (accessibility)**: The person chips are in a labelled group; the progress bar has an accessible name ("Turns used: n of 8"); the safety note is a `role="alert"`; the help list opens by a 44px control.
  - Status: Partial (read from code; not tested with assistive tools or at phone widths).
  - Source: `Talk.tsx`; `components/SafetyNote.tsx`.

- **everyday-talk-NFR-02 (language)**: All on-screen text is English.
  - Status: Built.
  - Source: `webui/src/features/gym/feel/` string literals.

- **everyday-talk-NFR-03 (retention)**: Saved feedback is kept until deleted, with at most 50 items. Plans are kept in the plan list, up to 50 items.
  - Status: Built.
  - Source: `webui/src/features/people/lib/store.ts` (`listStore`, `MAX_ITEMS`).

- **everyday-talk-NFR-04 (privacy of AI use)**: The footer says the situation and messages are sent to the AI model. The saved feedback holds no conversation text, and the person's own lines are dropped after the habit check.
  - Status: Built.
  - Source: `Talk.tsx` (`PracticeLine`); `webui/src/features/people/actions.ts` (`talkSave`, `yourLines`).

- **everyday-talk-NFR-05 (safety)**: The page says it is practice, not therapy, and it names emergency services and trusted people.
  - Status: Built.
  - Source: `Talk.tsx` (`PracticeLine`); `components/SafetyNote.tsx`; `webui/src/features/gym/feel/lib/helplines.ts`.
