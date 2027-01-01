# Feeling patterns: flow

## Pages and order

1. **Open the page** at `/personal/feel/patterns`. Source: `webui/src/app/(authenticated)/personal/feel/patterns/page.tsx`, rendering `webui/src/features/gym/feel/components/Patterns.tsx`.
   - While loading: the counting placeholder shows.
2. **Read the lead line** at the top. It says one of three things (see the flow below).
3. **"What usually helps you"** (left, first card): the skills ranked by how often they helped. Each shows "better {n} of {m} times" and a bar. Below is "Strength usually goes from {a} to {b}." when ratings exist.
4. **"Check-in patterns"** (left, second card): counts once 10 check-ins exist; until then, a progress bar toward 10.
5. **"This week: what did you notice about yourself?"** (left, third card): write a note and save it. The ten newest notes are listed, each with a two-tap delete.
6. **"Monthly self-rating"** (right column): five statements, each with five answers. Open when none is saved this month; closed once rated.
7. **Footer line:** a note that the data is not sent to AI, with a link to the activity log.

## Page spec: feeling-patterns

### Identity

- **Route:** `/personal/feel/patterns`
- **Source:** `webui/src/app/(authenticated)/personal/feel/patterns/page.tsx` (server page) and `webui/src/features/gym/feel/components/Patterns.tsx` (client component).
- **Route groups and folders:** `(authenticated)`, `personal`, `feel`. None are in the URL.
- **Page title:** "What helps me | Feeling Exercises" (metadata). Heading on screen: "What helps me".

### Purpose

Show the person what has helped them, and what their saved feelings have been doing, without any AI reading of their words.

### Layout regions

1. Back link and help list (shared).
2. Header: title "What helps me" and description.
3. Status and error lines.
4. Summary card: the lead line, and the "Check in now" button.
5. Left column: "What usually helps you", "Check-in patterns", "This week: what did you notice about yourself?".
6. Right column: "Monthly self-rating".
7. Footer line (practice line with activity log link).

### On-screen text

**Back link and help (shared)**

- "← Feel"
- "I need help now"

**Header**

- Title: "What helps me"
- Description: "Your patterns, counted from what you saved. Slow skills have flat weeks, and that is normal."

**Summary card: lead line (one of three)**

- Strongest help: "Your strongest help so far: {skill}, better {n} of {m} {time or times}. Use it again the next time a feeling is strong." (The skill is one with at least 3 tries and at least one "better".)
- Progress: "Patterns start at 10 check-ins. You have {n}. {m} more to go." with a progress bar labelled "Check-ins toward your patterns".
- Ready: "Your patterns are ready below. Keep checking in to see if they change."
- Button: "Check in now"

**"What usually helps you" card**

- Heading: "What usually helps you"
- Empty state title: "Nothing counted yet"; text: "Try a two-minute skill when a feeling is strong, then say if it helped. For example: “Slow breathing: better 4 of 5 times”."; link "Start on Feel".
- Each skill row: skill title (for example "Slow breathing", "Cool down before you act", "Name it and step back", "Ground yourself", "Speak to yourself as a friend", "Reach one person", "Keep what is good"); "better {n} of {m} {time or times}"; bar labelled "{skill}: better {n} of {m} {times}"; and, when ratings exist, "Strength usually goes from {before} to {after}."
- Delete (when there are moments): "Delete"; armed as "Tap again to delete all {n} calm moments".

**"Check-in patterns" card**

- Heading: "Check-in patterns"
- Before 10 check-ins: "Patterns appear after 10 check-ins. You have {n}. Check in {m} more {time or times} to see them." Bar; link "Check in".
- After 10 check-ins:
  - "Most common feelings: {name} ({n}), …"
  - "Most common needs: {name} ({n}), …" (when there are needs)
  - "“{family}” check-ins come most often on {Weekday}." (when the weekday appears more than once)
  - "Average strength, last 4 weeks: {x} of 5" then "(the 4 weeks before: {y})" when there is an earlier average, then one of ". Lower than the 4 weeks before.", ". Higher than the 4 weeks before.", or ". About the same as the 4 weeks before.".

**"This week" note card**

- Heading: "This week: what did you notice about yourself?"
- Text area label (screen reader): "What did you notice about yourself?"
- Placeholder: "e.g. I go quiet when I am worried."
- Button: "Save"
- Each note: a date, then the note text, then "Delete" (armed: "Tap again to delete this note").
- Status after a save: "Saved."
- Safety note when the note text suggests danger.

**"Monthly self-rating" card**

- Heading: "Monthly self-rating"
- Help line: "Optional. How you see yourself this month, not a score of you. Saving again this month replaces it."
- Latest answers (when rated): each statement, then the label, then "(first time: {label})" when it differs from the first rating.
- Disclosure summary: "Rate this month"
- Statements (in order):
  1. "I notice what I am feeling"
  2. "I can calm myself when I need to"
  3. "I listen before I answer"
  4. "I keep going when progress is slow"
  5. "I get back up after a setback"
- Answer labels (in order): "Rarely", "Sometimes", "About half the time", "Often", "Nearly always"
- Button: "Save rating". Hint until all five are answered: "Answer all five to save."
- Delete (when any rating exists): "Delete", armed as "Tap again to delete all ratings".

**Footer**

- "This is practice, not therapy. If anyone is in danger, contact local emergency services or a trusted person. Saved to your account and not sent to any AI. All your days of showing up are in the activity log."

**Source of these strings:** `Patterns.tsx`; the skill titles in `calm.ts`; the rating statements and labels in `calm.ts`; the lead line logic in `patterns-view.ts`; the loading text in `loading.tsx` ("Counting your patterns…").

### States

- **Empty:** "What usually helps you" shows the worked example; "Check-in patterns" shows the progress toward 10; the rating card is open.
- **Loading:** "Counting your patterns…" with two placeholder cards.
- **Error:** an alert line under the header ("Something went wrong. Try again." for client failures, or the server's message).
- **Success:** "Saved." in the status line; the note list or rating summary updates.

### Actions

- **Check in now / Check in:** open the check-in screen. No save.
- **Start on Feel:** opens the Feel page.
- **Save (note):** saves a note. Disabled while empty or while saving.
- **Delete (note):** two taps; removes that note.
- **Delete (all moments or all ratings):** two taps; removes all of that kind.
- **Rate this month (disclosure) and Save rating:** saves the five answers. Disabled until all five are answered. Saving again in the same month replaces the earlier rating.

### Data on this page

See `data.md`.
