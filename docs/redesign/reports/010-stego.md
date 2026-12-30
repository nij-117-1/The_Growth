# 010 Steganography Lab (/think/codes/stego)

## Goal
Learn to spot a hidden message, and to make one to see how it works.

## What was wrong
- Find: the hidden characters could not be seen, so each call was a guess.
- Find: the answers came only after all 8, and calls could still be changed after marking.
- The random set was built on both server and browser, which caused a hydration error.
- Changing tab lost typed text and the half-done set.
- No history, no way to check your own text, only the sample picture could be used.

## What changed
- Two lenses on the message: invisible characters and line endings, with a count in words.
- Each call is answered and locked at once, with the secret or the reason it is clean.
- "Mark the set" is removed. A results view appears after the 8th message.
- Saved record per user and skill: score by kind, recent sets, what to look for next. Only scores are stored (`gym.stego-record`, last 50 sets).
- "Inspect your own text" runs in the browser.
- Hide in text: the result updates as you type ("Hide message" and "Check it reads back" are removed; "Reads back as" is always shown). Whitespace offers to add the missing lines.
- Hide in picture: your own picture can be the cover (scaled to 1600px at most), and it says how many colour values changed.
- Tabs keep their state and work with arrow keys.

## Verified
- The app's spec, rewritten for the new screen: 8 of 8 pass on the QA server.
- Unit tests for the stego logic, including the new `lib/record.test.ts`: all pass.
- Type check and lint: no errors in these files.
- Screenshots at 1366 and 390, light and dark: no sideways scroll, no console errors.
- Own semi-transparent PNG: hidden, downloaded and read back.
- At 390px, no tab, button, link, input or summary in the visible panel is under 44px.

## Not verified
- Screen reader behaviour, and a contrast measurement (theme tokens only, judged by eye).
- Switching master subject, and the "score not saved" message.
- A real phone: clipboard, large photos, and file download on iOS.

## Shared requests
None.

## Open decision
The Find record is not sent to the daily session or activity log. Add it if the other drills report there.
