# Design: how the leveling platform looks and behaves

For implementation subagents. This file covers looks, layout, words and states. Rules and numbers are in `../GAME_RULES.md`, order and ownership in `../STEPS.md`. If they differ from this file, they win.

Paths are under `webui/src/`. **[Exists]** means in the code today. **[New]** means to build. **[Change]** means it exists and gets new work. Written from code reading. The app was not run.

## 1. The idea

- **Growth rings.** Like a tree, a person grows a ring at a time. The ring is our one piece of art: rank badge, level progress, empty states.
- **A quiet instrument panel.** Dark, precise, lit at the edges. It reports facts and offers one next move.
- **One screen, one main button.** Everything else is quiet.
- **Nothing is ever red because of the person.** No streak flames, loss timers, missed counts or locks without a way in.
- Original only. No names, phrases, window shapes, sounds or art from Solo Leveling or any game or comic.

## 2. Foundations

### Colour

- Use theme tokens only: `background`, `card`, `foreground`, `muted-foreground`, `primary`, `border`, `ring`, `success`, `warning`, `destructive`, `--brand-gradient`. No hex, no Tailwind palette colours.
- One new token, `--panel-glow`, a `box-shadow` value. It names the glow that `globals.css` writes inline today. Decoration only: no meaning and no contrast duty. The card border still marks the edge.
  - Classic, light and dark: `none`.
  - Quest light: `0 0 12px oklch(0.5 0.21 285 / 0.12)`.
  - Quest dark: `0 0 14px oklch(0.8 0.13 225 / 0.18)`.

Contrast, computed from the token values, not measured on screen. Classic and Quest, light and dark:

- `muted-foreground` on card is 5.0:1 or better. Safe for small text.
- `primary` on card is 4.1:1 (Classic dark) to 10:1. Use it for icons, rings, bars, borders and large text. For small links use `foreground` with an underline in new blocks.
- `primary` on the `muted` track is 3.2:1 or better. Safe for progress bars.
- `success` is about 3.6:1 on light cards and `destructive` 3.4:1 to 3.8:1 in some themes. Colour the icon only. Write the words in `foreground`.
- `border` and `input` are under 2:1. A selected or current state therefore never relies on them: use `border-2 border-primary`, a check icon and a word.
- Colour is never the only signal.

### Type

- Fonts are the existing `font-sans` and `font-mono`. Quest already sets `h1` and `h2` in mono with wider spacing. Keep that.
- Page title `text-2xl font-semibold`. Big number (level, clock) `text-3xl font-bold tabular-nums`. Card title `text-lg font-semibold`. Body `text-sm` or `text-base`. Labels `text-sm text-muted-foreground`. `text-xs` only for tile captions.
- All numbers use `tabular-nums`. Sentence case. No all-caps words.

### Space and shape

- The 4px scale. Between blocks `space-y-4`. Panel `rounded-2xl border p-4 sm:p-5`. Tile `rounded-lg border p-2`.
- Buttons and rows are at least 44px high on touch (`min-h-11`).
- The authenticated layout pads the page. Feature pages add no outer padding. `max-w-6xl` is not a cap in this app, so use `max-w-4xl` or `FeaturePage` for focused work.

### Motion

- A new panel fades and rises 4px in 200ms. A ring or bar fills once in 400ms. Nothing loops except a loading spinner.
- Use `motion-safe:` keyframe classes (`animate-in`, `fade-in`). An unlayered rule in `globals.css` limits transitions on every element to colours, so a transform transition will not run.
- Reduced motion shows the end state at once.
- No sound, confetti, shake or full-screen takeover.

## 3. Quest and Classic

- **Quest** is on when `questLook` is true, which puts `data-quest-ui` on the page wrapper [Exists]. It already changes the theme tokens, heading font, card glow and progress glow.
- **Classic stays unchanged.** Every new style rule lives under `:has([data-quest-ui])`. New components use plain tokens, so in Classic they look like today's cards. Do not edit `:root` or `.dark` values.
- Classic gets the same facts and actions in plain words. "Daily quests" becomes "Today's list" (as `TodayPanel` does now), "quest" becomes "item", and there is no level-up line. Level, Rank and Trial stay, because they are facts.
- **Quest additions [New, S13]:** one 2px `primary` line along the top of the status window and the Finish panel (CSS, not an image), `--panel-glow`, and the ring art. No other ornament.
- Quest is on for people who never chose (D5, step S02). The existing Classic/Quest switch stays.

### Calm variant [New]

For Feel, health, food, money and body pages.

- Mark the page wrapper `data-calm`. CSS under it sets `--panel-glow: none`, removes progress glow, and gives headings the normal sans font. Colours stay those of the theme.
- The rule must beat the unlayered Quest rules, so write it after them in the same block.
- No XP, level, rank, quest words, rings, timers or congratulations. Saving says "Saved."
- Exercise and Boxing are the exception for XP: they show the Finish panel, with the calm look and no level-up flourish.
- S13 writes the CSS. The card that touches a page (W08) adds the attribute.

## 4. Shared blocks

New shared blocks live in `features/system/`. Use shadcn parts from `components/ui` and `EmptyState`, `LoadingState`, `ErrorState` from `features/common/components/states.tsx` [Exists]. The four states below are for each block that loads or saves.

Rules for all blocks:

- A loading state names the step and keeps typed input on screen.
- An error says what failed and what is safe, and has "Try again" or "Reload".
- Every control works by keyboard with a visible focus ring. Status changes use `role="status"`, errors `role="alert"`.
- AI text is labelled "Made by AI" or "Judged by AI".

### Status window [Change, S09]

Today: `activity-log/components/StatusWindow.tsx` shows overall level, XP to next, eight raw area totals and "Open quest log". No skill, rank or time.

```
Desktop
┌ Status ─────────────────────────────────────── Open log ┐
│ (ring) Python · Rank E      │ Mind    Knowledge  Craft   …│
│   6    Level 6              │ Lv 3    Lv 5       Lv 2     │
│        ████░░░ 120/600 XP   │ (eight area tiles, 4 x 2)   │
│        Overall level 9 · Time today 35 min                │
└───────────────────────────────────────────────────────────┘
Phone
┌ Status ─────────────┐
│ (6) Python · Rank E │
│ ████░░░ 120/600 XP  │
│ Overall 9 · 35 min  │
│ ▸ All areas         │
└─────────────────────┘
```

- Area tiles show the area level [New in S02] with XP below it. On phone they sit in a `<details>` "All areas".
- Buttons: "Open log", "Add a skill".
- Empty: no skill shows "No skill yet. Add one, for example Public speaking." and "Add a skill". No XP yet shows Level 1 and "Finish one practice to earn XP."
- Loading: skeleton of the same height, so the page does not jump.
- Error: "Your status could not be loaded. Nothing was changed." and "Reload".
- A11y: `section` named by its heading. Progress has `aria-label="Progress to level 7"`. The ring is `aria-hidden` because the level is written beside it. Tiles are a `dl`.

### Quest card [New, S06]

Replaces the quest rows of `today/components/TodayPanel.tsx` on Today and of `QuestSummary.tsx` on the log page [both Exist].

```
┌ Growth                                      To do ┐
│ Debate: remote work, Hard                          │
│ 1 round · You often skip the strongest objection.  │
│ [ Start ]                                  [ Swap ] │
└────────────────────────────────────────────────────┘
```

- Kind word: "Duty", "Growth", "Proof". Then app, topic, difficulty, amount and one line why.
- Desktop: three cards in one row. Phone: stacked, buttons full width for the first open card, others compact.
- Only the first open card has a filled "Start". The rest are outline.
- Buttons: "Start", "Swap". After the one swap the others show no "Swap", and a line says "You swapped one today."
- Done: check icon, "Done", a quieter card, no button. There is no checkbox: the log completes it.
- All done: "Day complete. Rest counts too."
- Light day: "A light one today."
- Coming back: one card, "Welcome back. One light quest today.", and "Continue where you stopped". No day count.
- Empty: "Nothing planned. Add a skill or a task." with both links.
- Loading: three skeleton cards, "Choosing today's quests".
- Error: one source failing gives fewer cards and "Some items could not be loaded." Without AI, code-picked cards show with no AI label.
- A11y: an ordered list. Each button name includes the quest, for example `aria-label="Start: Debate, remote work"`.

### Finish panel [New, S04]

The one ending of every training app. It replaces the per-app result header, not the app's own detail.

```
┌ Finished ───────────────────────────────┐
│ +45 XP                                  │
│ Hard, 8 of 10, no help.                 │
│ Knowledge +45 · Python +45              │
│ Python › Decorators: Normal → Hard      │
│ Today's quests: 2 of 3                  │
│ Next: Review the 2 you missed           │
│ [ Review my mistakes ]   Back to Today  │
└─────────────────────────────────────────┘
```

- Order: XP, why, what it raised, last time against this time, quest progress, next step, buttons.
- Desktop: below the result, `max-w-4xl`. Phone: same order, both buttons full width.
- Main button is the handoff verb, for example "Test yourself", "Review my mistakes", "Take the trial". Quiet button: "Back to Today".
- AI-judged work adds "Judged by AI", each rule with its reason and quote in a `<details>` "Why this grade", one "Try next time" line, and "Judge again" once.
- Zero XP is said with the reason: "0 XP. This app has paid 3 times today. It still counts as practice."
- No XP apps show "Saved." and the next step only.
- Loading: "Recording your result". The answers stay visible. "Judging your answer" for AI.
- AI down: "+20 XP now. The bonus is added when judging works. Your answer is kept."
- Save error: "Your result is here, but it could not be recorded." and "Record again". Recording twice counts once.
- A11y: heading "Finished" receives focus when the panel appears. XP is text, not only animation. Rule results use the words "Met", "Partly", "Not met".

### Level-up message [New, S13]

- A strip inside the Finish panel, above the XP. Not a popup and not a toast.
- Words: "Level 7 in Python." "Overall level 10." "Mind level 4." "Rank D in Python. Trial passed."
- Link: "See skill record". One ring fill, once. Nothing to dismiss.
- A11y: `role="status"`. Classic has no strip, and the new level shows as a plain line.

### Skill switch [New, S04C and S04D]

```
[ For Python ✓ | General ]   Part: [ Decorators ▾ ]
```

- Top of the training app, under the title. Phone: switch full width, choice below it.
- Buttons: "For <skill>", "General". Choice: "Choose for me" (start value), "Whole skill", then subskills. Long names wrap.
- Selected is marked with a check, border and `aria-pressed`, as `ViewSwitch.tsx` does.
- Game in Skill mode, when the skill's main area is not Mind: "Python is only the theme. XP goes to Mind."
- Theme-only app: "Decorators is the theme. Your stage does not change."
- During a round the switch is replaced by text "For Python: Decorators". Changes apply to the next round.
- Empty: no skill means no switch. No subskills means no choice, plus "Add subskills".
- Loading: rendered by the server, so it never flashes a wrong mode.
- Error: unknown skill id shows General and "That skill was not found, so this is General."
- A11y: a group named "Topic for this round". The choice has the label "Part".

### Practice/Test switch [New, F3 and S04E]

```
[ Practice ✓ | Test ]
No timer. Hints and extra tries, for fewer XP.
```

- Two buttons with one line under them. Test line: "Timed. One try. No hints. 10 questions, 10 minutes."
- Start button: "Start practice" or "Start test".
- Test locked after a low score: "Finish one practice on this part first." and "Start practice". This is a way in, not a penalty.
- Apps that cannot be timed show no switch.
- A11y: radio group named "Mode". The description is linked with `aria-describedby`.

### Test clock [New, F3]. The Edge has its own server clock [Exists]

```
┌ 08:12 left · Question 3 of 10 ─────── [ Send answers ] ┐
```

- Sticky under the navbar (`top-(--navbar-height)`). Phone: time and count on one line, "Send answers" at the end of the questions too.
- Time comes from the server. Reload keeps it.
- At one minute: `warning` icon and "1 minute left." once. No flashing, pulsing or red digits.
- Confirm: "Send answers now? You cannot change them after." with "Send answers" and "Keep answering".
- Time up: "Time is up. Your answers were sent."
- Before start: "Need more time? Extra time is in Settings."
- Loading: "Making your questions". A failure here says "Your try was not used."
- Send error: "Could not send. Your answers are kept." and "Send again".
- A11y: the digits are not a live region. Announce only the one-minute notice and time up. Set `scroll-margin-top` so the sticky bar never covers the focused field.

### Help buttons [New, F3]

- Exact words: "Hint (fewer XP)", "Try again (fewer XP)", "Show the answer". Practice only.
- After a wrong answer: "Not yet." with "Try again (fewer XP)" and "Show the answer". The right answer stays hidden.
- One line near them, one task: "One help halves the bonus. Two or more give 20 XP." For a set: "A question counts half after one help, and not at all after more."
- One task only: before showing an answer with no try, "Shown without a try gives 10 XP. Show it?" with "Show the answer" and "Keep trying". In a set, a shown question counts 0.
- After help is used: "1 hint used." Outline buttons, never filled, and "Check answer" stays the main one.
- Loading: "Getting a hint". Error: "No hint right now. This did not count." Old sets with no hint hide the hint button.
- A11y: the hint appears as `role="status"` next to its question.

### Rank badge [New, S13]

```
   ╭─╮
  ( D )   Rank D
   ╰─╯
```

- Original ring mark: a circle of six arc segments, filled from E (1) to S (6), with the letter in the centre. Inline SVG with `currentColor`.
- Sizes: 24px in lists, 56px in headers. The text "Rank D" is beside it, or it has `aria-label="Rank D, 2 of 6"`.
- One colour, `primary`, for all ranks. No metal or rarity colours.
- Rank E is normal, not greyed. Unknown shows "Rank not available".

### Subskill list [New, F2]

```
Desktop
Part          Stage    Best   Last            Weak point
Decorators ★  Hard     Hard   8/10 · 12 Dec   arguments    [Practise][Test][⋯]
Phone
┌ Decorators ★ Focus        Stage: Hard ┐
│ Last: Normal, 8 of 10, 12 December    │
│ Weak point: arguments                 │
│ [ Practise ]  [ Test ]          [ ⋯ ] │
└───────────────────────────────────────┘
```

- Cards on phone and a `table` from `md` up.
- Buttons: "Practise", "Test", "Add subskill", "Suggest missing ones". Menu: "Rename", "Move up", "Move down", "Merge into…", "Set stage", "Focus", "Archive", and "Delete" only with no results. Archived list: "Bring back".
- A hand-set stage says "set by you". Not tried for 30 days: "Try a quick check first." A fourth focus says "Three focus parts at most."
- Empty: "No parts yet. Add one, for example Decorators." with both add buttons.
- AI suggestions: checkboxes and "Add selected". Nothing is saved before that.
- Loading: "Finding parts of Python". Error: the list stays and "Suggestions are not available. You can still add by hand."
- A11y: menu button named "Actions for Decorators". Reorder needs no dragging.

### Trial checklist [New, S07]

```
Trial D · 3 of 5 ready
✓ Skill level 5
○ 1 of 2 different apps              Open Mastery
✓ 3 good results at Normal or harder
○ 1 of 2 parts                       Practise Classes
✓ One Prove app
[ Start trial ]  (shown when all are met)
```

- Numbers come from code. Same layout on both widths, each action under its line on phone.
- Every unmet line has a link that does it. Never the word "locked".
- Before start: "Judged by AI. Three tasks. Two must pass. A miss costs nothing." For A and S: "All three must pass." Evidence trials say what to record and that the AI does not judge form or safety.
- After: each part with reasons, "Why this task", and "Practise what was missing" or "See skill record".
- Loading: "Setting your trial". Error: "The trial could not be set. Nothing started." Judging error: "Your answers are kept." and "Judge again".
- All ranks earned: "Rank S. No further trials."
- A11y: a list where each item starts with hidden "Done:" or "To do:".

### Time display [New, S03 and S10]

- Label "Time invested". Format "45 min", "3 h 05 min". Places: status window (today), skill record (total), Progress Time tab (today, week, per skill, per app).
- Never beside XP in a way that suggests a trade. No goal ring, no target, no "less than last week".
- Empty: "No time yet. It starts when you practise." Off: "Time tracking is off." with "Turn on in Settings".
- Loading: skeleton. Error: "Time could not be loaded." Delete: "Delete time history" with a confirm naming it.
- Charts have the same numbers as a list. Spoken form is "3 hours 5 minutes".

### Choose-first page [New, W cards, only for approved groups]

- `PageHeader`, then one card per activity: icon, name, one line, an example, last used. The whole card is one link.
- Desktop 2 or 3 columns, phone 1. Do not preselect.
- Last used, if any, is marked "Last used". `?topic=`, `?skill=` and `?sub=` are kept on the card links.
- Static, so no empty or loading state. A hidden admin card is left out.
- Build on the card style of `menu-hubs` [Exists], not a second search.

### Tabs page [Exists: `ToolTabsHub`]

- For two or three views of one thing, pass `title`, and an `icon` and `description` per tab. Tabs live in `?tool=`.
- For more tabs, omit `title` to get the scrolling bar, and put your own `h1` above it.
- Keep its guard for an answer still being written. Each tab has its own empty, loading and error state.
- A11y: Radix gives arrow keys. Labels are words, not icons alone.

## 5. Page templates

### Today `/dashboard` [Change, S09]

```
Desktop                                  Phone
┌ Status window (full width) ─────────┐  ┌ Status (compact) ┐
├ Quest ──────┬ Quest ──────┬ Quest ──┤  ├ Quest 1  [Start] │
├ Main quest line │ Stressed now      │  ├ Quest 2          │
└ Goal, list, assistant, rest ────────┘  ├ Quest 3          │
                                         └ Main quest, rest ┘
```

- Status and the first quest show without scrolling at 1366 by 768 and on a phone. The quote and greeting move below them.
- The one main button is "Start" on the first open quest. The existing "Next step" panel shows only when there are no quests.
- "Stressed now" is a quiet button, always in the first screen or one tap away.
- Notices (password, AI not set up) stay on top, one line each. No section is dropped without saying so.

### Skill record `/skills/<id>` [New, S08; Subskills page first in F2]

- Header: skill name, rank badge, level with bar, time invested, next trial line and "See trial". Phone: stacked.
- Tabs: Overview, Subskills, Growth, Trials, Milestones, Scores, Practice, Skill tree. Use the scrolling tab bar. Full Milestones, Scores and Practice pages move in only if G02 is approved. Without it the record shows a summary and a link.
- Overview: trial checklist, weakest parts, last results, "Start starting check" and "Skip" when offered.
- Growth: first and latest side by side on desktop, stacked on phone, real answers, "No clear difference" shown plainly. Button "Start growth check".
- Learning notes: a list with "Delete" per note.
- `/skills` [Change]: cards with rank and time. Empty: "Choose a skill", "New skill", "Help me choose" (Skill Guide). Archive beside Delete.

### Profile [New, S08A]

- One column, opened from the account menu: "Who you are" (name, overall level, eight areas), "Your skills" (rank, level, time, next trial), "Your proof" (trials, growth checks, best work), "About you".
- Only "About you" can be edited: "Save", "Empty it", and "Sent to the AI as background."
- Desktop: two columns for skills and proof. No sharing or comparison.

### Training app [Change, S04 onwards]

Before:

- Title, one line, skill switch, Practice/Test switch, topic (prefilled from the handoff), difficulty with "Last time: Normal, 8 of 10, 12 December. Today: Hard.", then one button.
- Desktop: setup in `max-w-4xl`, history beside it with `FeaturePage` aside. Phone: history collapsed below.

During:

- Only the task, progress and answer. Switches become one line of text. Test adds the clock.
- Main button "Check answer" or "Send answers". "Stop practice" is quiet and says what is kept.
- Leaving with typed work asks first.

After:

- Score, then the Finish panel, then question by question in `<details>`. Wrong ones open first.
- A finished set offers "Review missed (no XP)". "New questions" is the way to earn again.

Expedition [New, S11]: the same template with a top line "1 Learn · 2 Practise · 3 Prove", current step in words, and "Leave and resume later".

### Hub: Train and other areas [Change]

- Keep `MenuHub` [Exists] with search, groups and "Pick up again". Train groups: Think, Communicate, Language, Create, Learn, Remember, Test.
- Quest look adds no badges or XP on hub cards. Empty search: the existing example and a clear button.
- Progress `/growth` uses a tabs page: Overview and Time (S10). Log and Weekly review become tabs only if G03 is approved.

### Tool page [Exists, mostly unchanged]

- `PageHeader`, the tool, its states. No Finish panel, XP, rank or switches, and no time beat.
- It inherits theme tokens only. Money, food and body pages take the calm variant.
- "Next step" links are allowed where a handoff makes sense.

## 6. Accessibility and checks (WCAG 2.2 AA)

- Reflow at 320px with no sideways page scroll. The tab bar may scroll inside itself.
- Targets at least 24px, 44px on phones. Focus is never hidden under sticky bars.
- One `h1` per page, ordered headings, `aria-current` on the current tab or step.
- A handoff fills the topic, so nobody types it twice. Help words and placement stay the same in every app.
- A timer is part of a test. Extra time is offered, and practice is always untimed.
- Every subagent reports what was not checked. Contrast and layout need a look in the running app, in light and dark, Quest and Classic.

## Open questions

- D2 and D3: choose-first pages and merged tabs depend on approval in `../MERGE_DECISIONS.md`.
- `ToolTabsHub` header style was made for two or three tabs. The skill record's eight need the other style, as set above. Check it on a phone.
- The root layout loads Geist and `globals.css` names Plus Jakarta Sans as `font-sans`. Which one renders was not checked. This design uses the token either way.
- `GAME_RULES.md` writes the cost on "Hint" and "Try again" only. "Show the answer" keeps its short name, with the cost in the confirm and the line near it.
