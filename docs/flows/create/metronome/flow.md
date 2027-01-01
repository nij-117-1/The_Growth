# Metronome: flow

## Steps

1. **Open the tool.** Route `/create/studio/metronome`. The page shows the beat row, the status line, Start, and the speed and settings. See Page 1.
2. **Set the speed.** Use one of four buttons (−5, −1, +1, +5) or the "Speed" slider. The speed is a whole number from 40 to 208 beats a minute. The tempo name under the number changes at each threshold (for example "Andante, walking pace" at 80).
3. **Set the beats in a bar.** "Beats in a bar" offers 2, 3, 4, and 6. Default is 4.
4. **Set the silent bars.** "Silent bars" offers "Never" (default), "Every 4th bar", and "Every 2nd bar".
5. **Start.** Press "Start". The first click plays after a lead-in of about a tenth of a second. It is higher than the others, and the first beat circle lights with it. The status reads "Keep with the click."
   - Branch: the browser cannot play sound, so the message "This browser cannot play sound." appears and nothing plays.
6. **Keep time.** The beat circles light in turn, and "Bar N" counts the bars from the start.
   - Branch: a silent bar. The click and the lit circle stop, the circles turn dashed, and the status reads "Silent bar: keep the beat yourself." The next bar sounds again when it is not silent.
7. **Change settings while it runs (optional).** The speed, the beats in a bar, and the silent bars change on the next beat. The click does not restart.
8. **Stop.** Press "Stop". The click stops, the circles clear, and the status reads "Press Start to hear the click." again. Nothing is saved.

## Page 1: Metronome

**Identity**

- **Route**: `/create/studio/metronome`.
- **Source files**: `webui/src/app/(authenticated)/create/studio/metronome/page.tsx` (server component). The metronome is `webui/src/features/gym/studio/components/Metronome.tsx` (client component).
- **Route group folder**: `(authenticated)`, not part of the URL.
- **Page title**: "Metronome | Studio".

**Purpose**

- Give a steady click to practise with, with optional silent bars to test the person's own timing.

**Layout regions**

1. Back link: "← Music".
2. Heading and blurb.
3. Main card (two columns from the small breakpoint up; one column below):
   - Left: the beat row, the bar and status text, and the Start or Stop button.
   - Right: the speed label, the speed controls with the number, the tempo line, the slider, "Beats in a bar", "Silent bars", and the silent-bar note.
4. Note line: "Start slowly. Raise the speed only when you can play it cleanly."
5. Error message, when one applies.

**On-screen text**

- Header (`page.tsx`): "Metronome"; blurb "A steady click to practise with."; back "← Music".
- Card (aria label "Metronome"):
  - Bar text: "Bar N" while running, or "Not playing".
  - Status line (role status): "Press Start to hear the click." (stopped), "Silent bar: keep the beat yourself." (silent bar), or "Keep with the click." (running).
  - Button: "Start" (with a play icon), then "Stop" (with a square icon).
- Speed:
  - Label "Speed".
  - Buttons: visible text "−5" and "−1" (slower), "+1" and "+5" (faster). Their accessible names are "Slower by 5", "Slower by 1", "Faster by 1", and "Faster by 5".
  - Number: the current speed, for example "80".
  - Tempo line: "beats a minute · " followed by the tempo name and gloss, for example "beats a minute · Andante, walking pace".
  - Tempo names: Largo (very slow, below 60), Adagio (slow, below 76), Andante (walking pace, below 108), Moderato (moderate, below 120), Allegro (fast, below 156), Presto (very fast, 156 and above).
  - Slider: range input from 40 to 208.
- Settings:
  - "Beats in a bar" with options "2", "3", "4", "6".
  - "Silent bars" with options "Never", "Every 4th bar", "Every 2nd bar".
  - Note: "On a silent bar the click and the beat row stop, so you keep time alone."
- Note line: "Start slowly. Raise the speed only when you can play it cleanly."
- Error: "This browser cannot play sound."

**States**

- **Empty**: not applicable. The tool has no saved data, so it always shows the controls and the stopped state.
- **Loading**: no separate loading screen. The page renders at once after the sign-in check.
- **Error (sound)**: "This browser cannot play sound." The controls still change.
- **Running**: the bar number, the lit circle, and the status line update each beat.
- **Silent bar**: the circles are dashed, and the status says to keep the beat.
- **Success**: not applicable; nothing is saved.

**Actions**

- **Start**: starts the click. No confirmation. Nothing saved.
- **Stop**: stops the click and clears the circles. No confirmation. Nothing saved.
- **−5, −1, +1, +5**: change the speed by that amount, kept between 40 and 208. Applies on the next beat when running.
- **Speed slider**: sets any speed from 40 to 208. Applies on the next beat when running.
- **Beats in a bar** and **Silent bars** options: change the pattern on the next beat when running.
- **← Music**: leaves the tool. The click stops when the page is left.

**Data on this page**

- None. The Metronome writes nothing. See `data.md`.
