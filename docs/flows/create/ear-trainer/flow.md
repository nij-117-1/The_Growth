# Ear trainer: flow

## Steps

1. **Open the tool.** Route `/create/studio/ear-trainer`, with an optional `?mode=<id>`. The server page reads the mode and the person's results. See Page 1.
2. **Choose a mode.** The control "Practise" lists the six modes. Choosing a mode ends any round in progress and clears its answers. The mode from the address is selected when present.
3. **Start a round.** Press "Start a round of 10" (or Space while idle). The first sound plays at once, and the question "Sound 1 of 10" appears.
   - Two-note modes play the root note, then the second note 0.7 seconds later.
   - Chords play all their notes together.
4. **Listen and answer.** Press one of the answer buttons, or press its number key (1 to the number of answers). Each answer is judged at once.
   - Branch: "Play again" (or Space before an answer) plays the question sound again.
   - Branch: the answer is right, so the result line reads "Yes: it was …". The right answer is marked with a check mark.
   - Branch: the answer is wrong, so the result line reads "Not quite: it was …", and both the right and the picked answers are marked.
5. **Compare (after an answer).** Press any answer to hear it from the same root. The gap ruler and the words below it show the distance in semitones, or the notes of a chord. Buttons that are neither the answer nor the pick are disabled.
6. **Next sound.** "Next sound" (or Space after an answer) plays a new sound. After the tenth answer, the button reads "See the round result" instead.
7. **Round result.** "Round of 10 done" appears with the count right, the sounds missed (with a count for repeats), and two actions: "Start another round" and "Back to the music plan".
8. **Optional: meet the sounds.** Under "Meet the sounds first", the person can play each answer from C4. Where a tune hook exists, it is shown beside the answer.

Each answer is saved as it is given (step 4), so a round that is not finished still keeps its answers.

## Page 1: Ear trainer

**Identity**

- **Route**: `/create/studio/ear-trainer`, with optional `?mode=<id>`.
- **Source files**: `webui/src/app/(authenticated)/create/studio/ear-trainer/page.tsx` (server component). The trainer is `webui/src/features/gym/studio/components/EarTrainer.tsx` (client component).
- **Route group folder**: `(authenticated)`, not part of the URL.
- **Page title**: "Ear trainer | Studio".

**Purpose**

- Train the ear to tell intervals and chords apart by listening, in rounds of ten.

**Layout regions**

1. Back link: "← Music".
2. Heading and blurb.
3. Mode switch, labelled "Practise".
4. Question card (main column), which shows one of:
   - Before a round: the explanation and the start button.
   - During a round: the sound count, the question, the play or next button, the answer buttons, the key hint, the result line, and the gap ruler.
   - After a round: the round result.
5. Side panel "This round" (right column on wide screens, below on narrow ones): the round progress, the trend, the weak sounds, the failure message, the empty example, and "Meet the sounds first".
6. Error message, when one applies.

**On-screen text**

- Header (`page.tsx`): "Ear trainer"; blurb "Listen, then name what you heard. Your answers are saved; no sound is."; back "← Music".
- Mode switch: label "Practise"; option labels are the six mode names: "Higher or lower", "5th or octave", "Easy intervals", "Six intervals", "All intervals", "Chords".
- Question text (one per mode, `music.ts`):
  - Higher or lower: "Is the second note higher, lower or the same?"
  - Other interval modes: "How far apart are the two notes?"
  - Chords: "What kind of chord is this?"
- Before a round: "Ten sounds make a round. The first one plays as soon as you start."
- Start button: "Start a round of 10" (the number is the round size).
- During a round:
  - "Sound N of 10" (the number is the sound being answered, or the last one answered after a reveal).
  - Buttons: "Play again", "Next sound", "See the round result".
  - Answer labels: "Higher", "Lower", "Same" (Higher or lower); "Perfect 5th", "Octave" (5th or octave); "Major 3rd", "Perfect 5th", "Octave" (Easy intervals); "Major 2nd", "Major 3rd", "Perfect 4th", "Perfect 5th", "Major 6th", "Octave" (Six intervals); "Minor 2nd" to "Octave" (All intervals); "Major", "Minor", "Diminished", "Augmented" (Chords). After a reveal, the right answer shows "✓ " and the picked wrong answer shows "✗ ".
  - Key hint (from the large breakpoint up): "Keys 1 to N answer. Space plays again, or goes on after an answer." (N is the number of answers in the mode).
  - Result line: "Yes: it was LABEL, starting on NOTE." or "Not quite: it was LABEL, starting on NOTE. Press the two marked answers to hear the difference."
  - Gap words: "N semitones up." or "N semitones down." or "The same note twice." For chords: "Notes: NOTE · NOTE · NOTE."
- Round result (`role` region "Round result"):
  - "Round of 10 done"
  - "N of 10 right"
  - "Missed this round", then each missed sound, with " × N" when missed more than once
  - "The sounds you missed come up more often next round."
  - "No misses this round." (when nothing was missed)
  - Buttons: "Start another round", "Back to the music plan".
- Side panel (`aria-label` "This round"):
  - "This round"; "N of 10"; progress bar label "Round progress"; "N right so far" or "No answers yet".
  - Trend: "Last 7 days: N%." with " The 7 days before: N%." when there is older data; or "Nothing yet this week. The week before: N%."; or "Your earlier results could not be loaded."
  - "Today in this practise: N answers." (or "1 answer").
  - "You miss A and B most, so they come up more often." (the two weakest sounds).
  - Empty title "No answers in this practise yet" and example "Example: two notes 7 semitones apart make a Perfect 5th, the start of Twinkle, Twinkle, Little Star."
  - "Meet the sounds first" (the disclosure's summary). Each answer has a button with its label (the play icon has no text). For interval modes other than Higher or lower, a line reads "Think of" and the tune name, for example "Think of Twinkle, Twinkle, Little Star" for the perfect fifth.
- Errors: "This browser cannot play sound." and "Your last result was not saved. You can keep practising."

**States**

- **Empty**: no answers yet in this mode. The side panel shows the example. The round can start at once.
- **Loading**: no separate loading screen. The server reads the history before the page draws.
- **Error (history)**: "Your earlier results could not be loaded." The round still works.
- **Error (audio)**: "This browser cannot play sound." The sound does not play and no round starts.
- **Error (save)**: "Your last result was not saved. You can keep practising." The round continues.
- **In progress**: a question with its buttons; the count "Sound N of 10"; the side-panel bar fills as answers come in.
- **Success**: the round result, with the count and the misses, and "Start another round".

**Actions**

- **Mode switch**: changes the mode, ends the round, and clears its answers. No confirmation. Answers already given stay saved.
- **Start a round of 10**: starts a round and plays the first sound. Nothing saved.
- **Play again**: plays the question sound again. Nothing saved.
- **Answer button** (or its number key): records the answer and saves one result. Not confirmed; answers cannot be changed after they are given.
- **Answer button after a reveal**: plays that answer from the same root. Nothing saved.
- **Next sound**: plays a new sound. Nothing saved.
- **See the round result**: shows the round result. Nothing saved.
- **Start another round**: clears the round's answers and starts again.
- **Back to the music plan** and **← Music**: leave the tool. Nothing saved by leaving.
- **Meet the sounds first**: a disclosure. Each "Play" plays that answer from C4. Nothing saved.

**Data on this page**

- Each answer writes one practice-log entry and one activity-log entry. See `data.md`.
