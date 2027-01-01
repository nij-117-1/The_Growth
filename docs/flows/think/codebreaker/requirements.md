# Codebreaker: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **CODEBREAKER-FR-01**: The person opens a case at level 1, 2, or 3, either written by AI or ready-made.
  - Status: Built.
  - Acceptance check: choose "Level 2" and press "Ready-made case"; the caption reads "Level 2 · Ready-made scene" and a sender and encrypted text show.
  - Source: `Codebreaker.tsx` (`starter`, `open`); `actions.ts` (`newCaseAction`).
- **CODEBREAKER-FR-02**: A case's message is sealed on the server, and the browser cannot read it.
  - Status: Built.
  - Acceptance check: inspect the browser's copy of the case; only the token and the encrypted text are present.
  - Source: `actions.ts` (`encryptSecret`); `Codebreaker.tsx` (`Work`).
- **CODEBREAKER-FR-03**: The person names the method and decodes the message, and the check says whether each is right.
  - Status: Built.
  - Acceptance check: check with the right method and a wrong message; the result reads "Method: correct. Message: not yet.".
  - Source: `Codebreaker.tsx` (result card); `actions.ts` (`checkCaseAction`).
- **CODEBREAKER-FR-04**: Up to three hints per case, in order.
  - Status: Built.
  - Acceptance check: press the hint button three times; the button then reads "Hint (0 left)" and is disabled.
  - Source: `ciphers.ts` (`MAX_HINTS = 3`); `actions.ts` (`hintAction`).
- **CODEBREAKER-FR-05**: The solution steps are sent only once the case is solved or the solution is shown.
  - Status: Built.
  - Acceptance check: check a wrong answer; no steps show. Show the solution; the steps show.
  - Source: `actions.ts` (`checkCaseAction`, `solution`).
- **CODEBREAKER-FR-06**: Only the first counted check per case goes on the record.
  - Status: Built.
  - Acceptance check: check the same case twice; the codebook's counts go up by one.
  - Source: `lib/progress.ts` (`record`, `done`); `actions.ts`.
- **CODEBREAKER-FR-07**: A clean solve (right method, right message, at most one hint) moves the level up after two in a row at the same level; a missed message moves it down.
  - Status: Built.
  - Acceptance check: two clean solves at level 1 move the level to 2; a missed case at level 2 without a solve moves it to 1.
  - Source: `lib/progress.ts` (`record`); `Codebook.tsx` (next-step line).
- **CODEBREAKER-FR-08**: The codebook shows progress per method, grouped by level.
  - Status: Built.
  - Acceptance check: after one counted solve of a Caesar case, the Caesar row reads "decoded 1 of 1, named 1".
  - Source: `components/Codebook.tsx`.
- **CODEBREAKER-FR-09**: An AI scene that fails the checks is replaced by a ready-made case, with a notice.
  - Status: Built.
  - Acceptance check: with the AI returning an invalid message, the caption reads "Ready-made scene" and the notice reads "The AI case did not pass the checks, so this is a ready-made one.".
  - Source: `actions.ts` (`newCaseAction`).
- **CODEBREAKER-FR-10**: An AI debrief is available once a case is closed, and it names what went well, what to try next, and a habit to practise.
  - Status: Built.
  - Acceptance check: close a case; "Get AI debrief" is shown; press it; the three labels "Went well", "Try next", and "Habit to practise" show.
  - Source: `Codebreaker.tsx`; `actions.ts` (`debriefAction`).
- **CODEBREAKER-FR-11**: The worksheet fills every copy of a symbol when one letter is typed, and "Use as my answer" copies the letters into the answer.
  - Status: Built.
  - Acceptance check: type one letter under a repeated symbol; every copy fills; press "Use as my answer" once every symbol is filled.
  - Source: `components/Worksheet.tsx`; `lib/worksheet.ts`.
- **CODEBREAKER-FR-12**: Opening a new case over open work needs a second press.
  - Status: Built.
  - Acceptance check: with an answer typed, press "New AI case"; the label reads "Discard this case?"; press again; the case is replaced.
  - Source: `Codebreaker.tsx` (`open`).
- **CODEBREAKER-FR-13**: The worked example is not recorded.
  - Status: Built.
  - Acceptance check: with no case open, complete the worked example; the codebook is unchanged.
  - Source: `Codebreaker.tsx` (`EXAMPLE`, the worksheet with no action).

## Non-functional

- **CODEBREAKER-NFR-01**: Every case action checks the owner of the sealed case against the signed-in person.
  - Status: Built.
  - Acceptance check: a token for another account is refused with "This case can no longer be checked. Open a new case.".
  - Source: `actions.ts` (`open`).
- **CODEBREAKER-NFR-02**: The AI scene request sends no personal data; the debrief sends the person's answer and reason.
  - Status: Built.
  - Acceptance check: the scene request has two sections (length rule and random seed); the debrief request has the person's answer and reason.
  - Source: `actions.ts` (`aiScene`, `debriefAction`).
- **CODEBREAKER-NFR-03**: The page tells the person what goes to the AI model.
  - Status: Built.
  - Acceptance check: the notes "An AI case sends your AI model only..." and "Sends the case, your chosen method, answer and reasoning to your AI model." are on the page.
  - Source: `Codebreaker.tsx`.
- **CODEBREAKER-NFR-04**: Text fields are 16px on phones, so the page does not zoom on focus.
  - Status: Built in the code. Not run on a phone.
  - Acceptance check: the answer field's computed size is 16px or more at phone width.
  - Source: `Codebreaker.tsx` (`field` class, `text-base`).
