# Record and listen: requirements

Status meanings: **Built** (the code does it), **Partial** (some of it), **Not built** (the catalogue asks for it and the code does not do it), **Unknown** (not settled by reading the code). Each check was judged by reading the code; none was run in a browser with a microphone.

## Functional requirements

1. **RECORD-AND-LISTEN-FR-01: Record a take.** Status: Built.
   - Record starts a take from the microphone; Stop ends it and keeps it in this browser.
   - Acceptance: press Record, allow the microphone, sing for five seconds, press Stop; one take appears at the top of "Your recordings" with its time.
   - Source: `webui/src/features/gym/studio/components/Recorder.tsx` (`start`, `onstop`); `webui/src/features/gym/studio/lib/takes.ts` (`saveTake`).

2. **RECORD-AND-LISTEN-FR-02: Nothing is uploaded.** Status: Built.
   - No take leaves the browser. The server receives only the activity name `record` and the numbers 0 and 0.
   - Acceptance: record a take with the browser's network log open; no request carries the audio. Not run; the check is from code reading.
   - Source: `Recorder.tsx` (no fetch or upload); `actions.ts` (`result` schema: activity, correct, total).

3. **RECORD-AND-LISTEN-FR-03: Takes stay with the person.** Status: Built.
   - Takes are stored with the signed-in person's username and listed only for that username.
   - Acceptance: a take saved for one username does not appear when the list is read for another.
   - Source: `takes.ts` (`listTakes` filters by `owner`); `data.ts` (`readStudioResults` gives the username).

4. **RECORD-AND-LISTEN-FR-04: Three-minute limit.** Status: Built.
   - A take stops by itself after 180 seconds, and the status says so while recording.
   - Acceptance: a take left running reaches "3:00" and stops; the take is kept.
   - Source: `Recorder.tsx` (`MAX_SECONDS`, `timer.current`).

5. **RECORD-AND-LISTEN-FR-05: Twenty takes at most.** Status: Built.
   - At 20 takes, Record is disabled and the status line says "You have 20 recordings. Delete one to record again."
   - Acceptance: with 20 takes in the list, the Record button is disabled.
   - Source: `takes.ts` (`MAX_TAKES`); `Recorder.tsx` (`full`).

6. **RECORD-AND-LISTEN-FR-06: Level and quiet warning.** Status: Built.
   - While recording, a bar shows the input level. After five seconds with almost no sound, the status line warns the person to check the microphone.
   - Acceptance: record in silence for five seconds; the status reads "No sound yet. Check that this is the microphone you are using, then sing or play closer to it."
   - Source: `webui/src/features/gym/studio/lib/recorder-meter.ts` (`inputLevel`, `silentSoFar`); `Recorder.tsx` (`startMeter`).

7. **RECORD-AND-LISTEN-FR-07: Listen back.** Status: Built.
   - Each take has an audio control labelled with its time. The newest is first; the oldest is marked "· your first" when there are two or more.
   - Acceptance: with two takes, the newer one is listed first and the older one ends with " · your first".
   - Source: `Recorder.tsx` (takes list).

8. **RECORD-AND-LISTEN-FR-08: Compare first and latest.** Status: Built.
   - With two or more takes, a compare card plays the first take and the latest take, each with its time.
   - Acceptance: with three takes, the compare card's captions read "First take" and "Latest" with the correct times.
   - Source: `Recorder.tsx` (`compare`).

9. **RECORD-AND-LISTEN-FR-09: Two-press delete.** Status: Built.
   - Delete asks "Delete the [date and time] recording?" on the first press; the second press deletes. Moving focus away cancels the question.
   - Acceptance: press Delete once; the label changes; press again; the take is removed from the list and from the browser's database.
   - Source: `Recorder.tsx` (`confirming`, `remove`, `onBlur`); `takes.ts` (`deleteTake`).

10. **RECORD-AND-LISTEN-FR-10: Starting notes.** Status: Built.
    - Six starting notes (C3, E3, G3, C4, E4, G4) play for two seconds. They are disabled while recording.
    - Acceptance: press "C4"; a two-second tone plays. Press "C4" during a recording; the button is disabled.
    - Source: `Recorder.tsx` (`REFERENCE`, `reference`); `music.ts` (`noteName`, `midiToFrequency`).

11. **RECORD-AND-LISTEN-FR-11: One practice result per take.** Status: Built.
    - Each kept take saves one practice result (activity `record`, 0 and 0), which the Music plan counts for "Sing or play".
    - Acceptance: record one take; one `record` entry appears in the practice log for today.
    - Source: `Recorder.tsx` (`results.save`); `webui/src/features/gym/studio/lib/ladder.ts` (`todaySteps`).

12. **RECORD-AND-LISTEN-FR-12: Practice result failure is shown.** Status: Built.
    - If the practice result cannot be saved, the message "Today’s practice was not counted." appears; the take is still kept.
    - Acceptance: with the save action failing, a take still appears in the list and the message appears.
    - Source: `results.tsx` (`useResults`); `Recorder.tsx` (`results.failed` line).

13. **RECORD-AND-LISTEN-FR-13: Browser cannot record.** Status: Built.
    - Without microphone recording support, or on an insecure address, the message "This browser cannot record here. Recording needs a secure (https) address." appears.
    - Acceptance: open the page on plain http without a local address; Record shows the message. Not run.
    - Source: `Recorder.tsx` (`start`, `navigator.mediaDevices` check).

14. **RECORD-AND-LISTEN-FR-14: Leaving mid-take.** Status: Built.
    - Leaving the page during a take releases the microphone and discards that take; no practice result is saved for it.
    - Acceptance: start a take, leave the page; the microphone indicator goes off and the take is not in the list when the page is opened again.
    - Source: `Recorder.tsx` (effect cleanup sets `onstop` to null and stops the tracks). Not run.

15. **RECORD-AND-LISTEN-FR-15: Saved takes that cannot be opened.** Status: Built.
    - If the browser's saved takes cannot be opened, the message "Saved recordings could not be opened in this browser. New ones last until you leave the page." appears and new takes still work for this visit.
    - Acceptance: with the database blocked, the message appears and Record still starts a take.
    - Source: `Recorder.tsx` (`listTakes(owner).catch`).

16. **RECORD-AND-LISTEN-FR-16: A take that cannot be kept.** Status: Partial.
    - If a take cannot be written to the browser's database, the message "This recording could not be kept. It will be gone when you leave the page." appears and the take stays in the list for this visit. The practice result was already saved, so a later check may count a take that is not in the browser.
    - Acceptance: with the database write failing, the message appears and the practice result exists. Not run.
    - Source: `Recorder.tsx` (`onstop`, order of `results.save` and `saveTake`).

17. **RECORD-AND-LISTEN-FR-17: Recording quality.** Status: Unknown.
    - Whether takes sound clear on common phones and laptops, and whether the microphone permission flow works on each browser, was not tested.
    - Acceptance: test on iOS Safari, Android Chrome, and desktop Chrome and Firefox; each records, plays back, and keeps the take after a reload.
    - Source: `Recorder.tsx`; `webui/src/features/voice/lib/audio.ts` (`preferredRecordingType`).

## Non-functional requirements

- **Accessibility**: Record and Stop are one button with a clear name; starting notes have names; each take has a labelled audio control; the status line and notices are status regions; errors are alerts; the elapsed time is hidden from assistive technology while recording (the status line carries the state). Not audited against WCAG 2.2 AA. The audio controls are the browser's own.
- **Language**: interface text is English, written in the code. Source: `Recorder.tsx`, `page.tsx`.
- **Retention**: takes are kept in the browser until deleted or until the browser's data is cleared. Practice results follow the log limits (5,000 and 50,000 entries). Source: `takes.ts`, `log.ts`, `entries.ts`.
- **Privacy**: audio is personal data. It is kept only on the device and never sent. The practice result is linked to the signed-in person and holds no sound. Source: `Recorder.tsx`, `actions.ts`. eu-compliance-review applies.
- **Performance**: the level meter runs once per animation frame while recording and is closed when recording ends. Source: `Recorder.tsx` (`startMeter`, `closeMeter`).

## Open questions about requirements

- RECORD-AND-LISTEN-FR-16: the order of the practice result and the browser save can leave a practice result for a take that was not kept. Whether that is acceptable was not decided in the code.
- FR-17 is Unknown until the checks above are run on real devices.
