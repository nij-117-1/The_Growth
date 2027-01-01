# Negotiation: flow

## Pages in order

1. Session list (route `/communicate/negotiation`, picker view). The person sees their negotiation sessions, or opens one.
2. Set-up (work view). The person sets the difficulty, stakes, domain, opponent style, and describes the situation (all default to "Random"). Or the person picks an example to fill the description.
   - Branch: a brief is created and an opening message from the opponent appears.
3. Negotiation (work view): the person trades messages with the opponent. The person can write a draft, ask the coach to review it beside the chat, and then send it.
4. Finish: the person writes the final outcome and ends the talk. The session report appears.
5. Progress (same page): the finished negotiation is listed, with the average score. The person can keep scores on the account (optional).

## Page spec: Negotiation (route `/communicate/negotiation`)

### Identity

- Route: `/communicate/negotiation`.
- Source: `webui/src/app/(authenticated)/communicate/negotiation/page.tsx` (route) and `webui/src/features/practice/negotiation/components/pages/NegotiationPage.tsx` (client component, marked `"use client"`).
- Route group: `(authenticated)`, not part of the URL.

### Purpose

Rehearse a money or terms conversation with an AI opponent, get coach feedback on drafts, and get a report at the end.

### Layout regions

1. Session list or the shell title "Negotiation Practice" with the description above.
2. Set-up form (settings, description, examples, and the start button).
3. Board: the chat (left) and the coach panel (right) on wide screens; stacked on phones.
4. Composer under the chat: the message box, send, and "ask the coach".
5. Report (after finishing), progress list, and the account save toggle.

### On-screen text

Shell (`NegotiationPage.tsx`, `ToolSessions` props):

- Title: "Negotiation Practice"
- Description: "Rehearse a money or terms conversation before the real one, with a coach at your side."

Set-up settings (defaults are "Random"):

- Settings: difficulty, stakes, domain, opponent style, and the description box.
- Example labels and texts (the example fills the description box):
  - "Chores at home": "My flatmate and I disagree about who cleans. I want a fair plan we will both keep."
  - "Screen time": "I want to agree screen time rules with my teenager that we can both live with."
  - "Family plans": "My family expects me at every weekend visit. I want to agree something less often without hurting anyone."
  - "Ask for a raise": "I want to ask my manager for a raise. I have taken on more responsibility this year, but budgets are tight."
  - "Rent increase": "My landlord wants to raise my rent at renewal. I like the flat and have always paid on time."
  - "Freelance rate": "A client says my freelance rate is too high and asks for a discount on a three-month project."
  - "Push back a deadline": "A stakeholder wants a release two weeks early with no extra people. I need to protect scope or the date."
- Validation messages (`types/index.ts`): "Pick or type a negotiation domain", "Keep the domain under 100 characters", "Pick or type an opponent style", "Keep the opponent style under 100 characters", "Keep your description under 1000 characters", "Write a draft to review".

Progress clear message: "Clear your progress list? This removes N finished negotiation(s) and their scores. Your current negotiation is not affected."

Other labels (the board, the composer, the coach panel, the report, and the progress list) were not read in full; see open questions in README.md.

States:

- Empty: the set-up form with the examples. The example panel (three steps: brief, talk, debrief) is the empty result, per the comment in the page (no model call).
- Loading: the shared request hook shows the pending state for the step in progress.
- Error: each action's message is shown; the typed message and draft are kept.
- Success: the opponent's reply in the chat; the coach review in the panel; the report after finishing.

Actions:

- Start: creates the brief and the opening message.
- Send a message: the opponent replies. Its reply and its internal position are kept with the conversation. The message box is cleared when the message is in the chat (if the person has not typed more).
- Ask the coach: reviews the draft. The review is kept with the draft it was written for.
- Finish: the person enters the final outcome and the report is produced.
- New negotiation: starts over with the progress list kept (confirmation if there is work in the current one).
- Clear progress: confirmation, then the local list is emptied.
- Save to account (toggle): turns on or off the keeping of scores on the account.

Data on this page: see [data.md](data.md).

## Open questions

- The report, coach panel and board labels were not read.
- The full set of choice labels (difficulty, stakes, domain, opponent style) was not read.
