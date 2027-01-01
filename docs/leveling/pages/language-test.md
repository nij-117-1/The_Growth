# Language test
Status: proposed merge G18
Address: `/linguistic/language-tester`
## Purpose
A person opens it to check what they know in the language, and to prove it.
## What is inside
Tabs, in `?tool=`.
- Multiple choice (old `/linguistic/language-tester`, first tab). AI questions at a CEFR level, explanations, "Retry missed" and past scores.
- Fill in the Blank (old `/linguistic/language-tester/fib`). Type the missing word. Exact answers are marked in code, others by AI. Hint and first letter.
- Translation Challenge (old `/linguistic/language-tester/challenge`). Translate one line, get a verdict and corrections, improve or see the model answer.
## Design
Tabs page (`ToolTabsHub`). See `../changes/DESIGN.md`.
```
Desktop                                  Phone
Language test  [Choice][Blank][Translate] [tabs]
┌ Skill, Mode ───┬ clock (Test) ─────┐   switches, form
│ level, topic   │ questions         │   sticky clock
│ [Start]        │ score, Finish     │   questions
└────────────────┴───────────────────┘   score, Finish panel
```
- Shared blocks: Tabs page, Skill switch, Practice/Test switch, Test clock, Help buttons, Finish panel, Handoff.
- Main button: "Start practice" or "Start test", then "Check answers" or "Send answers". Translation uses "New challenge" and "Check".
- Empty: a labelled example of the format.
- Loading: "Writing your questions". A failed start uses no try.
- Error: answers are kept, with a way to send again.
- Done: score, Finish panel, then each question, wrong ones first.
## Flow
Choose level and topic, choose the mode, start, answer, send or check, read the result. Next step: review the misses, or try the next level ("Try next level" is kept).
## Connections
- Comes from: the hub `/linguistic`; `skill-record.md` (a subskill's "Practise" or "Test"); `quest-board.md` Proof quest. They pass `?skill=`, `?sub=` and `?topic=`.
- Goes to: `linguistic-words.md` for missed words, if the app saves them (what is saved today was not checked). Back to `quest-board.md`.
- `?topic=` fills the situation field.
- Reads: language pair and level; in Skill mode the skill and subskill.
- Writes: source `linguistic`, area `language`, `measured`. Keys `linguistic:mcq:<set id>`, `linguistic:fib:<set id>`, `linguistic:translation:<set id>`. Learning note. Subskill stage. Time beats.
## Skill and modes
Skill switch and subskill: yes. From the menu it starts General (suggested, not decided). Practice/Test: yes on all three. Help and clock rules are in `../GAME_RULES.md`. In a test there are no hints, and the answer key does not reach the browser before sending. "Retry missed" is review, with no XP.
- These three are the only Language apps that move a subskill stage (suggested, not decided).
- Test times for Blank and Translation follow the MCQ times (suggested, not decided).
- CEFR to difficulty: A1 and A2 Easy, B1 Normal, B2 and C1 Hard, C2 Expert (suggested, not decided).
## If the merge is rejected
The three pages keep their addresses. Each gets its own switches, logging and Finish panel. The tester form stays shared (`TesterLayout`).
## Build
Card W04 in `../STEPS.md`, after S04C to S04E. Reuse `features/system/test-mode/`. Guide: `../changes/linguistic.md`, the three Language tester sections. Redirects come from S12.
## Done when
- Both old sub-addresses open their tab in one redirect.
- A test cannot be sent twice, and a reload keeps the time left.
- A hint lowers the bonus, and test mode shows no help buttons.
- General mode sends no skill name.
- Each translation challenge has at most one entry, and a better try raises it.
## Discussion points
- Start mode from the menu. Current: General (suggested). Other: Skill, as test apps do under `../GAME_RULES.md`.
- A timer on a one-line translation. Current: yes. Other: practice only.
- A skill named for one language while the pair is another. Current: warn (suggested). Other: block Skill mode.
## Decisions
