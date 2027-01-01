# Battleground Simulator: requirements

Status meanings: Built (the code does it), Partial (part is done), Not built (asked for but absent), Unknown (checked by reading only, not run).

## Functional

- **BAT-FR-01** (Built): The learner can set up a battle with a battleground, difficulty, and profile, with Random as an option for each.
  - Acceptance: press "Enter the battleground" with defaults; a battle board opens with a challenge and two health bars.
  - Source: `actions/index.ts` (`setupBattleAction`, `openingChallengeAction`), `components/BattlegroundLobby.tsx`, `lib/options.ts`.

- **BAT-FR-02** (Built): The learner can name a battleground that is not in the list.
  - Acceptance: fill "Or name your own battleground"; the battle uses that text as the domain.
  - Source: `components/BattlegroundLobby.tsx`, `types/index.ts` (`BattleStartFormSchema`).

- **BAT-FR-03** (Built): Each move is judged with a score, feedback, and health changes.
  - Acceptance: write a move and commit; a verdict shows a percentage, feedback, and health bars change by the verdict's values.
  - Source: `actions/index.ts` (`resolveRoundAction`), `components/results/RoundVerdict.tsx`, `components/results/BattlegroundBoard.tsx`.

- **BAT-FR-04** (Built): An empty move is refused.
  - Acceptance: commit with no text; the message "Write your move first" shows and no model call is made.
  - Source: `types/index.ts` (`BattleRoundRequestSchema`).

- **BAT-FR-05** (Built): The battle ends on victory, defeat, or when the learner ends it.
  - Acceptance: end the battle with "End battle" (second tap); the outcome shows "Battle over" and the record gets an entry with the reason "You ended the battle early. The opponent keeps the ground."
  - Source: `components/pages/BattlegroundPage.tsx`, `components/results/BattleOutcome.tsx`.

- **BAT-FR-06** (Built): An after-action review is written for a finished battle, with at least one round.
  - Acceptance: press "Review my decisions"; the review text shows with the note "After-action review, written by AI. Check it against your own judgement.". With no rounds the request is refused with "Play at least one round first".
  - Source: `actions/index.ts` (`debriefAction`), `types/index.ts` (`BattleDebriefRequestSchema`).

- **BAT-FR-07** (Built): The record lists finished battles, with the latest 10 shown.
  - Acceptance: finish two battles; both show in "Your record"; with more than 10, "Showing the latest 10." shows.
  - Source: `components/BattlegroundHistory.tsx`, `lib/archive.ts`.

- **BAT-FR-08** (Built): A drill from the review is offered for the next battle.
  - Acceptance: after a review, "Your drill this battle:" appears on the next battle; "Practise next:" appears in the record.
  - Source: `lib/progress.ts` (`latestDrill`, `drillFromDebrief`), `components/results/BattlegroundBoard.tsx`.

- **BAT-FR-09** (Built): Destructive actions need a second tap.
  - Acceptance: "End battle", "Clear history", and replacing an open battle each need a second tap; the label changes on the first tap.
  - Source: `components/TwoTapButton.tsx`, `hooks/useTwoTap.ts`, `BattlegroundPage.tsx`.

- **BAT-FR-10** (Built): A failed step keeps the learner's input.
  - Acceptance: make a step fail; the message appears and the move or settings stay in place.
  - Source: `actions/index.ts` (`attempt`), messages in `actions/index.ts`.

- **BAT-FR-11** (Partial): The open battle survives a reload.
  - Acceptance: start a battle, reload; the board returns. Not run in a browser; the mechanism is the saved session hook.
  - Source: `BattlegroundPage.tsx` (`usePersistedState` with key `practice.battleground.session.v2`).

- **BAT-FR-12** (Built): Round feedback can be read aloud.
  - Acceptance: press "Listen" on a verdict; the feedback is read by the voice feature.
  - Source: `components/results/RoundVerdict.tsx` (`ListenButton`).

- **BAT-FR-13** (Built): The verdict is labelled as AI-judged.
  - Acceptance: the note "Judged by AI. Weigh it against your own judgement." shows under each verdict.
  - Source: `components/results/RoundVerdict.tsx`.

## Non-functional

- **BAT-NFR-01** (Built, code only): Model calls are made only on the server, and the server keeps no battle state.
  - Acceptance: `lib/generate.ts` imports `server-only` and its header says the game state stays in the browser.
  - Source: `webui/src/features/practice/battleground/lib/generate.ts`.

- **BAT-NFR-02** (Built, code only): Input length limits.
  - Acceptance: the move is 4000 characters at most; the background 600; the include-or-avoid text 1000.
  - Source: `types/index.ts`.

- **BAT-NFR-03** (Unknown): Retention for the record and the open battle.
  - Acceptance: a written rule exists. None was found; the record is capped by `MAX_ARCHIVE`.
  - Source: `lib/archive.ts`.

- **BAT-NFR-04** (Unknown): Language. The interface is English only.
  - Acceptance: not tested.
  - Source: `components/*.tsx`.
