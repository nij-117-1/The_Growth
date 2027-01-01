# Chord and tune player: flow

## Steps

1. **Open the tool.** Route `/create/studio/chord-player`. The page opens on the Chords tab with the line "C Am F G" already typed, so there is something to play at once. See Page 1.
2. **Choose a tab.** "What you type" offers "Chords" and "A tune". Each tab keeps its own line.
3. **Type or pick names.**
   - Type words separated by spaces, commas, or bars. Each word is read as a chord (Chords tab) or a note (A tune tab).
   - Or press a key button: for chords, C, Dm, Em, F, G, Am, or Bdim; for notes, C, D, E, F, G, A, B, or C5. The button adds the name to the end of the line.
   - Or press an example under "Start with one of these" (shown only when the line is empty). The example replaces the line and switches to its tab.
   - Branch: a word that cannot be read is listed under "Skipped: …" with examples of valid names. It is left out of the blocks and of the sound.
4. **See the blocks.** Each readable word becomes a block with its name and its note names (for example "C E G"). The blocks appear in order.
5. **Hear a block (optional).** Press a block to hear that chord or note alone for one second. The block is highlighted while it sounds.
6. **Play the line.** Press "Play" (or press Enter in the typing field). The blocks sound in order, and each lights as it starts. A chord lasts two beats; a note lasts one beat, at the chosen speed.
   - Branch: "Repeat" on, so the line starts again after the last block with no gap, until Stop is pressed.
   - Branch: "Repeat" off, so the line stops after the last block.
7. **Change the speed (optional).** "Speed" offers Slow (70), Medium (100), and Fast (140). Changing the speed stops playback.
8. **Clear and put back (optional).** "Clear" empties the line and keeps a copy. "Put back" restores the copy. It is available only until the line changes again.
9. **Stop.** "Stop" ends playback at once and clears the highlight.

## Page 1: Chord and tune player

**Identity**

- **Route**: `/create/studio/chord-player`.
- **Source files**: `webui/src/app/(authenticated)/create/studio/chord-player/page.tsx` (server component). The player is `webui/src/features/gym/studio/components/ChordPlayer.tsx` (client component).
- **Route group folder**: `(authenticated)`, not part of the URL.
- **Page title**: "Chord and tune player | Studio".

**Purpose**

- Type chords or a tune and hear it play, so the person can check a progression or a melody by ear.

**Layout regions**

1. Back link: "← Music".
2. Heading and blurb.
3. Playback card: the heading ("Progression" or "Tune"), the note "Plays in your browser. Nothing is sent anywhere.", the blocks, the speed, Play or Stop, Repeat, and any error.
4. "Your music" card: the tab choice, the typing field, the key buttons, the skipped-words line, the examples (when the line is empty), and Clear and Put back.

**On-screen text**

- Header (`page.tsx`): "Chord and tune player"; blurb "Type it, then hear it."; back "← Music".
- Playback card (`ChordPlayer.tsx`):
  - Heading: "Progression" (Chords tab) or "Tune" (A tune tab).
  - Note: "Plays in your browser. Nothing is sent anywhere."
  - Empty line: "Nothing to play yet. Type a chord below, or tap one of the buttons." (Chords tab) or "Nothing to play yet. Type a note below, or tap one of the buttons." (A tune tab).
  - Block list label: "Chords in order. Tap one to hear it." or "Notes in order. Tap one to hear it."
  - Each block button has the accessible name "Hear NAME" and shows the name and the note names.
  - Choice "Speed" with "Slow", "Medium", "Fast".
  - Buttons: "Play" (with a play icon), then "Stop" (with a square icon) while playing.
  - Checkbox label "Repeat".
  - Error: "This browser cannot play sound."
- "Your music" card:
  - Tab choice "What you type" with "Chords" and "A tune".
  - Field label: "Chords, separated by spaces" or "Notes, separated by spaces". The field holds up to 300 characters and plays when Enter is pressed.
  - Key buttons group, labelled "Add a chord from the key of C" (buttons C, Dm, Em, F, G, Am, Bdim) or "Add a note" (buttons C, D, E, F, G, A, B, C5).
  - Skipped line: "Skipped: WORDS. Try names like C, Am, G7 or Dm7." (Chords) or "Skipped: WORDS. Try names like C, F#, Bb or C5." (A tune).
  - When the line is empty: "Start with one of these", then the examples for the tab:
    - Chords: "Pop: C G Am F", "Minor: Am F C G", "Jazz: Dm7 G7 Cmaj7", "Blues: C7 F7 C7 G7".
    - A tune: "Mary had a little lamb: E D C D E E E", "Ode to Joy: E E F G G F E D C C D E E D D".
  - Buttons: "Clear" and, after a clear, "Put back".

**States**

- **Empty**: no line typed. The playback card shows the "Nothing to play yet" line, Play is disabled, and the examples are shown.
- **Loading**: not applicable; the page reads no data.
- **Error (sound)**: "This browser cannot play sound." Playback does not start.
- **Partly readable line**: the readable words play, and the skipped words are listed.
- **Playing**: the block that is sounding is highlighted (the current step), and Play becomes Stop.
- **Success**: not applicable; nothing is saved.

**Actions**

- **Play**: starts the line at the chosen speed. Disabled when no block can be read. No confirmation; nothing saved.
- **Stop**: ends playback and clears the highlight. Nothing saved.
- **A block button**: plays that block alone for one second. Nothing saved.
- **Repeat**: loops the line while on. Turning it on or off stops playback.
- **Speed buttons**: change the speed and stop playback.
- **Typing**: changes the line and stops playback. Clears the "Put back" copy.
- **Enter in the field**: plays the line, when there is something to play.
- **Key buttons**: add the name to the end of the line.
- **Examples**: fill the line, switch to the example's tab, and stop playback.
- **Clear**: empties the line. Not confirmed, because "Put back" restores it.
- **Put back**: restores the cleared line and its tab.
- **← Music**: leaves the tool. Playback stops when the page is left.

**Data on this page**

- None. The tool writes nothing. See `data.md`.
