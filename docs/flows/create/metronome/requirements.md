# Metronome: requirements

Status meanings: **Built** (the code does it), **Partial** (some of it), **Not built** (the catalogue asks for it and the code does not do it), **Unknown** (not settled by reading the code). Each check was judged by reading the code; none was run in a browser or heard.

## Functional requirements

1. **METRONOME-FR-01: Steady click.** Status: Built.
   - Start plays a click at the chosen speed, one click per beat, until Stop is pressed.
   - Acceptance: at 120 beats a minute, the clicks are half a second apart.
   - Source: `webui/src/features/gym/studio/components/Metronome.tsx` (`start`, `schedule`); `webui/src/features/gym/studio/lib/metronome.ts` (`beatSeconds`).

2. **METRONOME-FR-02: Speed range.** Status: Built.
   - The speed is a whole number from 40 to 208 beats a minute. The step buttons and the slider both keep to that range.
   - Acceptance: press "+5" at 205; the number reads 208 and stays there.
   - Source: `metronome.ts` (`MIN_BPM`, `MAX_BPM`, `clampBpm`); `Metronome.tsx` (`nudge`, slider `min`/`max`).

3. **METRONOME-FR-03: Tempo name.** Status: Built.
   - The tempo line shows the Italian name and a plain gloss for the speed.
   - Acceptance: at 80 the line reads "beats a minute · Andante, walking pace".
   - Source: `metronome.ts` (`tempoName`); `Metronome.tsx` (tempo line).

4. **METRONOME-FR-04: Accent on the first beat.** Status: Built.
   - The first beat of each bar is higher (1500 Hz) than the others (1000 Hz).
   - Acceptance: with 4 beats in a bar, every fourth click is the higher tone.
   - Source: `Metronome.tsx` (`tone(... click.accent ? 1500 : 1000 ...)`); `metronome.ts` (`clickFor`).

5. **METRONOME-FR-05: Beats in a bar.** Status: Built.
   - The person chooses 2, 3, 4, or 6 beats in a bar. The beat row shows that many circles.
   - Acceptance: choose 3; the beat row shows three circles, and the accent falls every third click.
   - Source: `Metronome.tsx` (`BEATS`, beat row); `metronome.ts` (`clickFor`).

6. **METRONOME-FR-06: Silent bars.** Status: Built.
   - "Every 2nd bar" makes bars 2, 4, 6 and so on silent; "Every 4th bar" makes bars 4, 8, 12 and so on silent. In a silent bar there is no click and the beat circles are dashed.
   - Acceptance: choose "Every 4th bar" with 4 beats; the fourth bar has no click, and the status reads "Silent bar: keep the beat yourself."
   - Source: `metronome.ts` (`clickFor`, `silentEvery`); `Metronome.tsx` (`DROPS`, status line).

7. **METRONOME-FR-07: Changes apply on the next beat.** Status: Built.
   - Changing the speed, beats, or silent bars while running takes effect on the next beat without restarting the click.
   - Acceptance: while running, press "+5"; the next beat is at the new speed and the click does not stop.
   - Source: `Metronome.tsx` (`settings` ref, updated by an effect).

8. **METRONOME-FR-08: Stop.** Status: Built.
   - Stop ends the click at once, and clears the beat circles and the bar text.
   - Acceptance: press Stop; no further click plays, and the status reads "Press Start to hear the click."
   - Source: `Metronome.tsx` (`stop`).

9. **METRONOME-FR-09: Sleep-safe timing.** Status: Built.
   - If the browser tab was asleep, the clicks resume from now instead of playing the missed beats at once.
   - Acceptance: background the tab for ten seconds while running; on return, no burst of clicks plays.
   - Source: `Metronome.tsx` (`schedule`, `next = Math.max(next, context.currentTime)`). Not run in a browser.

10. **METRONOME-FR-10: Sound not available.** Status: Built.
    - If the browser has no Web Audio, the message "This browser cannot play sound." appears and the click does not start.
    - Acceptance: with Web Audio removed, pressing Start shows the message.
    - Source: `Metronome.tsx` (`start`); `audio.ts` (`useAudio`).

11. **METRONOME-FR-11: Beat shown to the person.** Status: Partial.
    - The lit circle and the bar text show the current beat visually. Screen-reader users are not given each beat; the beat row is hidden from assistive technology and the status line only announces the state.
    - Acceptance: a screen-reader user hears each beat or can follow the beat in another way. Not met by the code.
    - Source: `Metronome.tsx` (beat row `aria-hidden`, status line).

12. **METRONOME-FR-12: Nothing is saved.** Status: Built.
    - The Metronome writes no practice result and no activity entry.
    - Acceptance: press Start and Stop; no new entry appears in the practice log or the activity log.
    - Source: `Metronome.tsx` (no results hook or save action imported); `page.tsx` (no data read).

## Non-functional requirements

- **Accessibility**: the step buttons have names that say the direction and amount; the slider is labelled "Speed"; the status line is a status region; the focus ring is visible; the beat circle's colour change respects reduced motion. Partial for each beat (FR-11). Not audited against WCAG 2.2 AA.
- **Language**: interface text is English, written in the code. Source: `Metronome.tsx`, `page.tsx`.
- **Retention**: not applicable; nothing is kept.
- **Privacy**: no personal data is handled by this tool. Source: `Metronome.tsx`, `page.tsx`. eu-compliance-review does not apply to the tool itself; the Create area's sign-in check still applies.
- **Performance**: the scheduler checks every 25 milliseconds and keeps about 0.15 seconds of clicks queued on the audio clock. Source: `Metronome.tsx` (`setInterval(schedule, 25)`, `< context.currentTime + 0.15`).

## Open questions about requirements

- The click timing was not measured by ear or with a tool. FR-01 and FR-09 rest on the code.
- Each beat is not announced to screen readers (FR-11). Whether the status line is enough was not tested.
