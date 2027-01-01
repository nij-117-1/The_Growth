# CV Builder: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **CVBUILDER-FR-01**: The CV is built from the person's own text, the skills marked Can show, and the work lines they tick. No text is generated.
  - Status: Built.
  - Acceptance check: the preview's text equals the fields typed plus the ticked lines; the footnote reads "No AI."
  - Source: `webui/src/features/career/lib/board.ts` (`cvMarkdown`); `webui/src/features/career/components/CvBuilder.tsx`.
- **CVBUILDER-FR-02**: A CV with nothing typed or ticked previews a labelled example that cannot be copied or downloaded.
  - Status: Built.
  - Acceptance check: on a new account the badge "Example, not your CV" shows and "Copy" and "Download" are disabled.
  - Source: `webui/src/features/career/lib/cv-view.ts` (`cvIsBlank`); `CvBuilder.tsx` (`EXAMPLE`).
- **CVBUILDER-FR-03**: The "Before you apply" list names what is missing, and each item links to the place to fix it.
  - Status: Built.
  - Acceptance check: with an empty name the list includes "Add your name", and the link focuses the name field.
  - Source: `webui/src/features/career/lib/cv-view.ts` (`cvChecklist`); `CvBuilder.tsx` (`jumpToField`).
- **CVBUILDER-FR-04**: Copy puts the CV text on the clipboard and says so.
  - Status: Built.
  - Acceptance check: press "Copy"; the message reads "Copied. Paste it where you apply, then check the layout there."
  - Source: `CvBuilder.tsx` (`copy`).
- **CVBUILDER-FR-05**: Download saves the CV as `cv.md`.
  - Status: Built.
  - Acceptance check: press "Download"; the file is named `cv.md` and contains the same text as the preview.
  - Source: `CvBuilder.tsx` (`download`).
- **CVBUILDER-FR-06**: Work lines come from Get known entries and achieved milestones, and only the ticked ones appear on the CV.
  - Status: Built.
  - Acceptance check: tick one of two work lines; the preview section "Work I can show" lists only that line.
  - Source: `webui/src/features/career/lib/evidence.ts`; `webui/src/features/career/lib/board.ts` (`cvMarkdown`).
- **CVBUILDER-FR-07**: Work lines are offered from every Get known entry in the account, not only the active path.
  - Status: Partial.
  - Acceptance check: with entries on two paths, both paths' entries appear in the tick list.
  - Source: `webui/src/features/career/lib/evidence.ts` (`readKnown(username)`). Known gap: the list is not filtered by path. The page footnote says the lines come from "Get known (all skills)", which is the account-wide list.
- **CVBUILDER-FR-08**: Unsaved changes are shown, and the browser asks before the page is closed.
  - Status: Built.
  - Acceptance check: type in a field; "Unsaved changes. Save to keep them." shows, and closing the tab prompts.
  - Source: `CvBuilder.tsx` (`dirty`, `beforeunload`).
- **CVBUILDER-FR-09**: No model is called from this page.
  - Status: Built.
  - Acceptance check: no network call to a model when typing, copying or downloading.
  - Source: `CvBuilder.tsx`; `webui/src/features/career/actions.ts` (`saveCvAction` has no model call).
- **CVBUILDER-FR-10**: A CV that cannot be read shows an alert and does not show the form.
  - Status: Built.
  - Acceptance check: with an unreadable file, the page shows "Your CV could not be loaded. Nothing was changed. Reload the page."
  - Source: `webui/src/app/(authenticated)/work/career/cv/page.tsx`.

## Non-functional

- **CVBUILDER-NFR-01 (accessibility)**: Each field has a label; tick rows are labelled; the preview is labelled as an example or as the person's CV.
  - Status: Built.
  - Acceptance check: the preview article's name reads "Example CV" while blank and "Your CV" when filled.
  - Source: `CvBuilder.tsx`.
- **CVBUILDER-NFR-02 (privacy)**: The CV is visible to the owner only; nothing is sent to a model or a third party by this page.
  - Status: Built.
  - Acceptance check: the footnote "Only your account can see it." shows; no outbound request on save, copy or download.
  - Source: `page.tsx`; `CvBuilder.tsx`.
- **CVBUILDER-NFR-03 (retention)**: No automatic deletion of the CV was found.
  - Status: Unknown.
  - Acceptance check: a written retention rule exists, or the owner confirms one.
  - Source: `webui/src/features/career/lib/store.ts`.
