# Everyday Phrases: requirements

Status meanings: **Built**, **Partial**, **Not built**, **Unknown** (checked by reading only).

## Functional

- **EVERYDAY-PHRASES-FR-01**: Offers twelve places in a fixed teaching order.
  - Status: Built.
  - Acceptance: the list shows twelve places in this order: Meeting people, At home, Street and directions, Bus and train, Café and restaurant, Shop and market, Doctor and pharmacy, At work, Bank and post office, Phone and messages, Renting and neighbours, Emergencies.
  - Source: `webui/src/features/linguistic/shared/places.ts`.
- **EVERYDAY-PHRASES-FR-02**: For an open place, shows a set of words, phrases, replies with answers, signs and a manners tip.
  - Status: Built.
  - Acceptance: an open place shows "Phrases to say", "Replies you may hear, and what to say back", "Words" and "Signs and labels" and "Manners:".
  - Source: `everyday/lib/situation.ts`, `everyday/components/PlaceDetail.tsx`, `LineSection.tsx`.
- **EVERYDAY-PHRASES-FR-03**: Keeps the set per user, so the same place returns the same set until a fresh one is asked for.
  - Status: Built.
  - Acceptance: reopening a place shows the same lines; "Make a fresh set" changes them.
  - Source: `everyday/actions/situation.ts` (`cachedContent`, `fresh`).
- **EVERYDAY-PHRASES-FR-04**: Each line can be listened to and saved to My Words.
  - Status: Built.
  - Acceptance: each line row has "Listen" and "Save word"; after saving, "Saved" links to `/linguistic/words`.
  - Source: `everyday/components/LineSection.tsx`, `words/components/SaveWordButton.tsx`.
- **EVERYDAY-PHRASES-FR-05**: A six-question self-check marks answers in the browser and saves wrong ones as mistakes.
  - Status: Built.
  - Acceptance: six questions (two replies, two phrases, one sign, one word), each with four choices; a wrong choice adds a mistake entry.
  - Source: `everyday/lib/quiz.ts` (`PLAN`, `OPTIONS`), `everyday/components/SelfCheck.tsx`, `memory/actions.ts`.
- **EVERYDAY-PHRASES-FR-06**: Finishing the check marks the place practised and suggests the next stop.
  - Status: Built.
  - Acceptance: after the last question, the list shows "Practised" for the place and the count rises; "Next stop" names the next unpractised place.
  - Source: `everyday/components/SelfCheck.tsx`, `everyday/lib/progress.ts` (`nextPlace`, `practisedCount`), `everyday/page.tsx`.
- **EVERYDAY-PHRASES-FR-07**: Links to Snap and to Language Roleplay for the same place.
  - Status: Built.
  - Acceptance: "Snap something here" goes to `/linguistic/snap`; "Practise this scene" goes to `/linguistic/roleplay?place=<id>`.
  - Source: `everyday/components/PlaceList.tsx`, `PlaceDetail.tsx`.
- **EVERYDAY-PHRASES-FR-08**: Labels generated content as AI-generated and states what is sent to the model.
  - Status: Built.
  - Acceptance: the place header shows "AI-generated, so check anything important. The place, your language pair, level and goal are sent to an AI model."
  - Source: `everyday/components/PlaceDetail.tsx`.
- **EVERYDAY-PHRASES-FR-09**: Shows the readable error and a retry when the set cannot be made.
  - Status: Built.
  - Acceptance: with a model error, the alert shows the message and "Try again".
  - Source: `PlaceDetail.tsx`, `shared/run.ts` (`engineAction`).

## Non-functional

- **EVERYDAY-PHRASES-NFR-01** (accessibility): Choices are in a labelled group; icon-only controls have labels; reduced motion is respected on the progress bar.
  - Status: Partial. Labels and group: Built. Screen-reader flow through the quiz: Unknown (not run).
  - Source: `SelfCheck.tsx`, `PlaceList.tsx`.
- **EVERYDAY-PHRASES-NFR-02** (retention): Sets up to 100 per file; mistakes up to 200; practice up to 300.
  - Status: Built.
  - Source: `shared/cache.ts`, `memory/memory.ts`.
- **EVERYDAY-PHRASES-NFR-03** (privacy): The place, the pair, the level and the goal are sent to the model; the fresh-set seed is a random value.
  - Status: Built (notice). Review under `eu-compliance-review`: Unknown.
  - Source: `everyday/actions/situation.ts`.
