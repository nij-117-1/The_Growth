# Battleground Simulator

Route: `/think/battleground` (page file `webui/src/app/(authenticated)/think/battleground/page.tsx`; `(authenticated)` is a route group and does not appear in the URL).

Catalogue line: "Practise deciding under pressure against an opponent that adapts, with every move scored and coached." (`docs/APP_CATALOGUE.md`, section Think.)

Page title: "Battleground Simulator". The route's metadata title is "Battleground Simulator" with the suffix "Practice".

## Summary

The Battleground Simulator is a turn-based exercise. The learner picks a battleground (a domain such as "Ransomware attack" or "Urban defence"), a difficulty, a callsign, their expertise, a combat style, and a background. An AI model builds the setting, the learner's profile, and an opponent with a hidden strategy. Each round the learner writes a move in a text box. The model judges the move, gives it a score from 0 to 100 percent, changes both sides' health, and picks the opponent's next tactic and challenge. The battle ends when one side reaches zero health, or when the learner ends it. An after-action review is then written.

Terms used in this folder:

- **Battle**: one run from set-up to the end. Has a mission objective, rules of engagement, and health for both sides (0 to 100).
- **Challenge**: the situation the learner must answer in a round. Has a briefing, a challenge, a question, constraints, and intel.
- **Tactic**: the opponent's move type, chosen from a fixed list of ten (for example "Ambush", "Deception").
- **Verdict**: the judge's score for one move (shown as a percentage) and the feedback.
- **Drill**: one practice suggestion taken from the after-action review, shown on the next battle.
- **Record**: the list of finished battles on this device (the archive), up to a fixed maximum.

## Where it is reached

- Category navigation: `webui/src/features/navigation/lib/app-categories.ts` lists `/think/battleground` under Think.
- Practice tool list: `webui/src/features/practice/lib/battleground-tools.ts` links to this route.
- Practice pages registry: `webui/src/features/pages/data/pages.ts` lists `/think/battleground`.
- Older address: `webui/src/features/navigation/lib/app-categories.ts` lists `/practice/battleground` as an alias of this route. Whether it redirects was read from code only.
- Only URL: `/think/battleground`.

## Sub-apps, tabs, and modes

There are no tabs. The page has three views inside one route:

- **Lobby** (`components/BattlegroundLobby.tsx`): the set-up form, with "Enter the battleground" (or "Start a new battle" when a battle exists), and the side panel with "What a round looks like" and the record.
- **Battle** (`components/results/BattlegroundBoard.tsx`): the front line (both health bars and score by round), the intelligence and challenge, the move box, and the commit button.
- **After-action** (`components/results/BattleOutcome.tsx`): the outcome (Victory, Defeat, or Battle over), "Review my decisions", and the review text.

The record (`components/BattlegroundHistory.tsx`) is shown in the lobby and lists finished battles with "Practise next:" for each drill. It is not a separate app.

## Access

- The route is in the `(authenticated)` group and uses the shared session component. The server actions in `webui/src/features/practice/battleground/actions/index.ts` do not call `validateIdentity()`; they call the model through `getLlmForCurrentUser()`. This was read from code only; see Open questions.

## Exits and outcomes

- **Commit this move**: sends the move for judging. Ctrl or ⌘ + Enter also commits.
- **End battle**: needs a second tap ("Tap again to end this battle"). The reason recorded is "You ended the battle early. The opponent keeps the ground."
- **Review my decisions**: asks the model for the after-action review.
- **Start a new battle / Enter the battleground**: with a battle open and a second tap ("Tap again to replace the battle"), the battle is replaced.
- **Clear history**: second tap, clears the record.
- **Practise next**: starts the lobby with the drill from a past battle.
- **Outcome**: Victory (opponent health 0 or less), Defeat (your health 0 or less), or Battle over (the battle ended otherwise). The text under the result is "Your forces were overwhelmed and the mission is lost.", "The opponent is eliminated. Mission accomplished.", or "The simulation concluded." (`BattlegroundPage.tsx`).

## Open questions

- The battle state is kept with the page's persisted state hooks. Inside the session component it is saved to the tool's session file; outside it, it is kept in the browser. The exact storage route after a reload was read from code only.
- The outcome text for a battle ended by the learner is taken from code; the page was not run.
- Layout at phone widths, the two-tap controls, and the history list were not run in a browser.
- The opponent, domains, and tactics are all AI-generated fiction built on military and security themes. The page says "The battle is AI-generated fiction." whether the model's text is checked for harm was not found.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, external calls.
- [flow.md](flow.md): pages, steps, and the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records, fields, lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Architecture note: `../../webui/architecture.md`.
