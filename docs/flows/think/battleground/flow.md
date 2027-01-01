# Battleground Simulator: flow

## Steps

1. The learner opens `/think/battleground`. The lobby shows the set-up form ("Choose your battleground", "Difficulty", "Callsign", "Your expertise", "Your combat style", "Background", "Include or avoid") and the side panel.
2. The learner chooses a battleground (or "Surprise me"), a difficulty, and optionally the other fields. Each field can be "Random".
3. "Enter the battleground" sends the set-up. The status reads "Setting up the battle…".
   - Branch: if the form is invalid, the first message shows (for example "Pick or type your expertise").
   - Branch: on failure, the message "The battle could not be set up. Your settings are kept, so try again." shows and the settings stay.
4. The opening challenge is requested. The status reads "Preparing the first challenge…". The battle board opens.
   - Branch: on failure, the board shows "The opponent could not prepare the first challenge. Try again." with a retry button.
5. The learner reads the intelligence ("Intelligence to analyse") and the challenge, then writes a move in the move box and presses "Commit this move" (or Ctrl or ⌘ + Enter). The button reads "Adjudicating…" while the judge works; the status reads "Judging your move…" with "Stop waiting".
   - Branch: an empty move is refused with "Write your move first".
   - Branch: on failure, "The opponent could not answer this move. Your move is kept, so try again."
6. The verdict appears: the round's score as a percentage, the feedback, what happened next ("Your move:" and the opponent's response), and the stronger move if given. The health bars change. The next challenge appears.
7. Steps 5 and 6 repeat until one side reaches 0 health or the learner ends the battle.
   - Branch: "End battle" needs a second tap ("Tap again to end this battle").
8. The outcome shows "Victory", "Defeat", or "Battle over". "Review my decisions" asks for the after-action review. The status reads "Writing your review…".
   - Branch: on failure: "The review could not be written. Your battle is kept, so try again."
9. The finished battle is added to the record (list of finished battles, "Your record" in the lobby). The record shows the latest 10 entries ("Showing the latest 10.") with "Practise next:" for a drill.
10. "Clear history" (second tap) removes the record.

## Page specs

### Page: Battleground Simulator (the only page)

**Identity**
- Route: `/think/battleground`
- Route file: `webui/src/app/(authenticated)/think/battleground/page.tsx` (server component)
- Client page: `webui/src/features/practice/battleground/components/pages/BattlegroundPage.tsx` (client component)
- Route group `(authenticated)` is not in the URL.

**Purpose**
- Let the learner make decisions under pressure in a turn-based battle, with each move scored and coached.

**Layout regions** (lobby)
1. Header: "Battleground Simulator" with the back control.
2. Form card: battleground, difficulty, callsign, and the other fields, then the note and the submit.
3. Side panel (`aside`): "What a round looks like" (example) or "Your record" once a battle has finished.

**Layout regions** (battle)
1. Header: "Battleground Simulator" (small caption), "End battle" (two-tap), and "New battle" (after a battle).
2. Front line: "Your health" and "Opponent health" bars, and "Score by round".
3. Intelligence and challenge (disclosure "Intelligence to analyse" is open by default).
4. Move box with the commit button and a hint.
5. Round verdict and "What happened next".
6. Drill box ("Your drill this battle:") and the opponent's plan ("Its plan:").

**On-screen text** (from `BattlegroundLobby.tsx`, `BattlegroundPage.tsx`, and `results/*.tsx`)

Lobby
- Heading: "Battleground Simulator"
- Legend: "Choose your battleground", with "Surprise me" for Random
- Field: "Or name your own battleground"; placeholder "e.g. Drone swarm attack on a port"
- Legend: "Difficulty" (Random, Easy, Medium, Hard)
- Fields: "Callsign" (placeholder "e.g. Viper"), "Your expertise", "Your combat style", "Background" (placeholder "e.g. 10 years as a SOC analyst, two live incident responses"), "Include or avoid" (placeholder "e.g. The attacker is a former employee. Keep the setting in the Baltic.")
- Note: "Your settings and moves are sent to your AI model. The battle is AI-generated fiction."
- Submit: "Enter the battleground" (or "Start a new battle" when a battle is open; "Tap again to replace the battle" after the first tap); pending "Preparing the first challenge…" or "Setting up the battle…"
- Side panel: "What a round looks like", with "Challenge:", "Your move:", "Verdict 80%:" example text (example made up for the page)

Battleground domain choices (`lib/options.ts`)
- Ransomware attack; Phishing and social engineering; Insider threat; Supply-chain compromise; Urban defence; Naval blockade; Hostile takeover; Market price war; Disaster response logistics

Battle
- Heading caption: "Battleground Simulator"
- "End battle"; armed: "Tap again to end this battle"
- "New battle"
- Health bars: "Your health", "Opponent health"
- Score strip: "Score by round", each round "R{n}"
- "Win by:" label before the win condition
- Opening error: "The first challenge has not been prepared yet. Your setup is saved." (or the error text), with a retry button
- "Intelligence to analyse" (disclosure)
- Move box placeholder: "e.g. Isolate the file servers first, then feed the attacker a decoy…"
- Hint: "Say what you do and why. Ctrl or ⌘ + Enter commits."
- "Commit this move" (pending "Adjudicating…")
- Status: "Judging your move…" with "Stop waiting"

Verdict (`results/RoundVerdict.tsx`)
- Judge note: "Judged by AI. Weigh it against your own judgement."
- Comparison lines: "You read it right." (match), "The judge rated it lower than you did." (over), "It did better than you expected." (under)
- Disclosure "What happened next", with "Your move:"
- Button: "Listen" (shared voice feature `ListenButton`; its accessible name is "Read round feedback aloud")

After-action (`results/BattleOutcome.tsx`)
- Outcome heading: "Victory", "Defeat", or "Battle over"
- Buttons: "Review my decisions" (pending "Writing your review…"); a stop button
- Note: "After-action review, written by AI. Check it against your own judgement."
- Section label: "After-action review"

Record (`BattlegroundHistory.tsx`)
- "Practise next:" in each entry
- "Showing the latest 10." when there are more than 10
- "Clear history" (two-tap)

Outcome texts (`BattlegroundPage.tsx`)
- "Your forces were overwhelmed and the mission is lost." (defeat)
- "The opponent is eliminated. Mission accomplished." (victory)
- "The simulation concluded." (other)
- Ended early: "You ended the battle early. The opponent keeps the ground."

**States**
- Empty (no battle): the lobby form and the "What a round looks like" example.
- Loading: the named status ("Setting up the battle…", "Preparing the first challenge…", "Judging your move…", "Writing your review…"). The inputs stay filled.
- Error: the message in a box with role "alert" near the action. The settings and the move are kept.
- Success: the board with the verdict; after the battle, the outcome and the review, and a new record entry.

**Actions**
- "Enter the battleground": creates a battle; replaces the open battle only after a second tap.
- "Commit this move": judges the move; cannot be undone (a committed move stays in the round).
- "Stop waiting": stops the wait; the move is kept.
- "End battle": second tap; the battle ends as "ended early".
- "Review my decisions": requests the review; can be repeated.
- "Clear history": second tap; clears the record.
- "Practise next": opens the lobby set with the drill.

**Data on this page**
- See `data.md`.
