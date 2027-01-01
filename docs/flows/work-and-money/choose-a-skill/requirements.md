# Choose a skill: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **CHOOSE-FR-01**: The page shows exactly three ideas for the person's answers, best fit first.
  - Status: Built.
  - Acceptance check: with "Computers" ticked and "About 3" hours, three ideas show, and the first has the interest "Computers" reason.
  - Source: `webui/src/features/career/lib/chooser.ts` (`choose`, `rankOptions`); `webui/src/features/career/lib/chooser-view.ts` (`pickIdeas`, `IDEAS_SHOWN`).
- **CHOOSE-FR-02**: Each idea shows the reasons it is there, in plain words.
  - Status: Built.
  - Acceptance check: an idea with the chosen interest lists "You picked {interest}"; an idea that costs money, with materials not allowed, lists "Some materials".
  - Source: `webui/src/features/career/lib/chooser-view.ts` (`reasonsFor`).
- **CHOOSE-FR-03**: Ideas that need paid materials are hidden unless the person says they can spend a little.
  - Status: Built.
  - Acceptance check: with the materials box unticked, "Cooking" and "Sewing and repair" do not appear; with it ticked, they can.
  - Source: `webui/src/features/career/lib/chooser.ts` (`rankOptions`).
- **CHOOSE-FR-04**: "Not this one" sets an idea aside and shows the next best idea; a button brings the set-aside ideas back.
  - Status: Built.
  - Acceptance check: press "Not this one" on the first idea; it leaves the list and a button "Show the 1 set aside again" appears.
  - Source: `webui/src/features/career/components/Chooser.tsx`; `chooser-view.ts` (`skipped` filter).
- **CHOOSE-FR-05**: "Start over" clears every answer and every set-aside idea.
  - Status: Built.
  - Acceptance check: after changing the answers, "Start over" returns hours to "About 3", unticks every interest, and is disabled again.
  - Source: `Chooser.tsx`.
- **CHOOSE-FR-06**: Nothing the person picks is saved.
  - Status: Built.
  - Acceptance check: reload the page; the answers are gone. No request is sent when answers change.
  - Source: `Chooser.tsx` (local state only); `webui/src/app/(authenticated)/work/career/choose/page.tsx` (no action).
- **CHOOSE-FR-07**: The page points to official sources for demand and pay, and does not claim either.
  - Status: Built.
  - Acceptance check: the folded card shows "These ideas make no claim about either." and three official links open in a new tab.
  - Source: `Chooser.tsx`.
- **CHOOSE-FR-08**: The page calls no AI model.
  - Status: Built.
  - Acceptance check: no network call to a model when answers change.
  - Source: `Chooser.tsx`; `chooser.ts`.

## Non-functional

- **CHOOSE-NFR-01 (accessibility)**: Each checkbox is labelled by its text, and the idea count is announced as a status.
  - Status: Built.
  - Acceptance check: a screen reader reads the interest name with each checkbox; the status line updates on change.
  - Source: `Chooser.tsx`.
- **CHOOSE-NFR-02 (privacy)**: No personal data is entered or stored.
  - Status: Built.
  - Acceptance check: no field asks for a name or contact; no save request on the page.
  - Source: `Chooser.tsx`.
- **CHOOSE-NFR-03 (retention)**: Not applicable; nothing is stored.
  - Status: Built.
  - Acceptance check: see CHOOSE-NFR-02.
  - Source: `Chooser.tsx`.
