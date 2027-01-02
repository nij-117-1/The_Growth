# v3.2 design standard

How every app page looks and behaves. Built on the root `DESIGN_STANDARD.md` and the UI rules in `webui/AGENTS.md`, which still apply for anything not said here.

**Desktop only for now.** Design and check at 1366 by 768 and 1920 by 1080. Do not redesign phone layouts until the owner asks, and do not break the ones that exist.

## 1. The main rule: little scrolling

The person should be able to start, work and finish without scrolling the page.

- The page fits the window at 1366 by 768. The navbar takes 64px and the page has its own margins, so plan for about 640px of height.
- If content is longer, **one panel scrolls, not the page**. The header, main button and answer box stay in place.
- Only one scrolling panel per column, and never one inside another.
- Show one thing at a time: one question, one mode, one step.
- Collections and long reading may scroll. Put search and filters in a bar that stays.
- Never cut content off to make it fit. With large text or a small window, the page must scroll normally.

Ways to save height, in this order:

1. Remove repeated titles and descriptions.
2. Put the description behind an info button.
3. Use the width: two columns instead of one long one.
4. Show the 3 or 4 fields that matter. The rest goes under "More options", with good defaults.
5. Replace the form with the result once there is one.
6. Move history and tips to a side panel that can be closed.
7. Use tabs for long results: Summary, Details, Next.

## 2. The ideal app page

```
+--------------------------------------------------------------------+
| Navbar                                              Skill: Python  |  64px
+--------------------------------------------------------------------+
| Test (i)   [MCQs | Written | Grade]    For Python | General   [New] |  about 56px
+----------------------------------------------+---------------------+
|                                              | Last time           |
|  Main work                                   | Normal, 8 of 10     |
|  one question, one step or one chat          |                     |  fills the
|                                              | Today: Hard         |  rest
|  only this part scrolls if it is long        |                     |
|                                              | History, tips       |
+----------------------------------------------+---------------------+
| Question 3 of 10     [Hint (fewer XP)]                  [Check]     |  about 56px
+--------------------------------------------------------------------+
```

- **Top bar, one row:** title, info button, modes, skill switch, New.
- **Work area:** the largest part of the screen.
- **Side panel, 320px:** last time, today's difficulty, history. Left out when it has nothing useful.
- **Action bar:** progress on the left, one main button on the right, always in the same place.

## 3. Three steps, one screen

Most training apps follow these steps. Each replaces the one before it, so the page never grows longer.

1. **Start.** A short form in the centre: topic, difficulty, Practice or Test. Everything is filled in already, so one click can start.
2. **Work.** The form goes. The top bar keeps the topic and difficulty.
3. **Result.** Score, XP earned, one thing to improve, and the next step. Details are in tabs.

Going back never loses what was typed.

```
Start                       Result
+------------------------+  +----------------------------------+
| Topic    [Decorators ] |  | 8 of 10    +45 XP    Level 6     |
| Level    [Hard       ] |  | To improve: closures in loops    |
| ( ) Practice  ( ) Test |  | [Summary] [Answers] [History]    |
| > More options         |  |                                  |
|              [ Start ] |  | [Review mistakes]  [Next: ...]   |
+------------------------+  +----------------------------------+
```

## 4. Apps with modes

Combined apps are listed in `app.md`.

- Up to 5 modes: a row in the top bar. More: a start page with cards.
- Each mode has its own address, so links, back and reload work.
- Show only the chosen mode. Do not stack modes down the page.
- Changing mode keeps the skill and topic. It asks first if work would be lost.
- During a test, modes are locked.
- On a narrow window the modes become a menu, not a second row.

## 5. Page types

Pick one for each screen.

| Type | Use for | Layout | Scrolling |
|---|---|---|---|
| Run | Form, then result | Inputs 380px, result beside it, or the three steps above | Result panel only |
| Stage | Drills, games, timers | Centred, at most 77.5rem, 320px side panel | None |
| Workspace | Chat, editor, map, reader | Full width and height | Inside panels |
| Collection | Lists, history, boards | Full width cards, filter bar that stays | Page may scroll |
| Document | Settings, long forms | Centred, at most 64rem, sections as tabs | At most about two screens |

What exists in the code:

- Run and Workspace: `ExplainerPageShell`. Its `layout="workspace"` already fills the window and swaps the form for the result. Debate and Diagram use it. Use this as the base.
- Run with a title bar and two columns (form left, work right): `ExplainerPageShell` with the `titleBar` option. The MCQ and Theoretical pages use it. See section 13.
- Stage: `FeaturePage`. It does not limit its height yet.
- Collection and Document: no shared component yet.

## 6. Header

- One `h1` per page. Modes do not add a second title.
- The purpose line sits behind the info button, and is shown in full on the start screen.
- The navbar shows the skill badge, or "General".
- Apps with the skill switch show "For <skill> | General" in the top bar.

## 7. Spacing and style

- One container, so header and content share edges.
- 1.5rem between blocks, 1rem inside a card. Smaller gaps are fine in a dense work area.
- Theme tokens only. Check light and dark.
- Switch columns by container width. No sideways scrolling.
- Do not use `max-w-5xl`, `6xl` or `7xl`. They have no effect here.
- At 1920, use the extra width for the side panel. Keep lines of text under about 75 characters.

## 8. States

- **Empty:** a real example and the next action, at most 15rem tall.
- **Loading:** name the step, keep the input visible, and keep the space so nothing jumps.
- **Error:** plain message beside the button that caused it, input kept.
- **Success:** the result, what was earned, and the next step.

## 9. Practice, Test and results

- Before starting: last time and today's difficulty.
- Help buttons carry their cost: "Hint (fewer XP)", "Try again (fewer XP)".
- After a wrong answer, keep the right one hidden. Offer "Try again" or "Show the answer".
- Test mode shows the time left in the top bar, has no hints, and gives feedback at the end.
- An AI grade shows each rule, the reason, and that an AI judged it.
- A locked trial shows what is missing, with a link to do it. Never only "locked".

## 10. Words

- Use: Status, Level, Rank, Quest, Trial, Expedition, Time invested.
- Short and calm: "Quest done. Mind +30."
- No guilt text, no countdown to a loss, no names from games or comics.

## 11. Accessibility

- WCAG 2.2 AA. Everything works by keyboard, with visible focus.
- A panel that scrolls can be reached and scrolled with the keyboard.
- At 200% zoom nothing is hidden or cut off.
- When a step changes, focus moves to the new step.
- Errors use `role="alert"`, progress uses `role="status"`. Respect reduced motion.
- A timer is announced to screen readers at sensible moments, not every second. The extra time setting applies to it.

## 12. Before a page is ready

- [ ] It names its page type.
- [ ] At 1366 by 768, Start, Work and Result need no page scrolling (Collection and Document excepted).
- [ ] The main button is visible the whole time.
- [ ] At 1920 by 1080, no large empty side.
- [ ] Checked with no data and a lot of data, light and dark.
- [ ] Keyboard pass, and 200% zoom.
- [ ] Existing phone layout still opens and works.
- [ ] Reviewed with the `screen-fix` skill.

Many pages are marked `Adopted design`. Keep their working area. Changing one to fit this layout needs the owner's yes.

## 13. Reference page: MCQ

The MCQ page (`features/practice/testing-portal`) is the first page built to this standard. Other pages copy its patterns. It is **not yet checked in a browser** at 1366 by 768 or 1920 by 1080, so treat the measurements below as the target, not as proven.

**Page frame**

- Slim title bar under the navbar: title, info button (shows the purpose line), mode choice (Practice | Test), Reset, Clear, and the session selector. One row.
- Two columns: form on the left (about 380px), work on the right. Each column scrolls on its own if it is long. The page does not.
- Do not repeat the title or description inside the form or the work area.

**Work area**

- Result toolbar on one row: view toggle, Submit (Test only), timer and count, Generate more, Copy, Download, AI notice. Wrap onto a second row only on narrow windows.
- Score and timer sit in one pill: `3 of 5 · 04:12 left`. The timer is hidden once the test is over.
- Question selector sits at the top of the questions and is collapsed by default. Opening it lists every question with its status.
- Back and Next sit inside the question card, not in a separate row.
- Result cards (Finish and save, Try the missed ones again, sure-and-wrong banner) sit **above** the question list, so the outcome is seen first.
- After a Test is submitted or times out, the summary replaces the questions. It lists every question, including unanswered ones, with: your answer, the right answer, status, and the reason.

**Footer (action bar)**

- Left: Reset answers (only when something is answered and the set is not done), and the keys hint (desktop only).
- Right: "Done with these questions?" and New set. The first press asks again; the second press discards. In Test mode this is hidden until the test is finished.
- The footer row is hidden when it has nothing to show.

**Session panel**

- Filter: All, General, one whole skill (with its subtopics), or one subtopic.
- Each row shows its skill and subtopic, so the place is clear without opening it.

**Buttons and targets**

- Phone: 44px tall (`h-11`) on every button. Desktop: 36px (`lg:h-9`).
- Actions on the same row use `gap-3`. Ghost buttons for secondary actions, one primary button per row.

**Rules that carry over**

- Practice reveals the right answer after each answer, and keeps the first answer for scoring.
- Test shows nothing until submit. No hints in Test.
- Help carries its cost in the label.
- Settings are remembered per place (skill, subtopic or General).
- The skill name is never sent to the model as the topic. A subtopic name is the default topic.

**For other pages, start from this list**

- [ ] Uses the title bar, with the info button for the description.
- [ ] Two columns on desktop, with one scrolling panel per column at most.
- [ ] Result above the list of work, not below it.
- [ ] One footer row: secondary action on the left, main action on the right.
- [ ] Status and timer combined in one pill.
- [ ] Buttons 44px on phone, 36px on desktop.
- [ ] Session or place filter works the same way as in the MCQ session panel.

## Later: mobile

Starts when the owner says so. Until then, no new phone layouts.
