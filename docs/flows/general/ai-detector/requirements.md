# AI Detector: requirements

Status key: Built (code does it and the check was read), Partial, Not built, Unknown.

## Functional

- **AI-DETECTOR-FR-01** Built. A person can paste text and get an AI-likeness estimate with a verdict, a reason, flagged patterns and suggested changes.
  - Acceptance: with text in the box, **Check text** shows **Estimate for your text** with one verdict badge, the **AI-like score** bar, **Flagged patterns (<n>)** and **Suggested changes (<n>)**.
  - Source: `webui/src/features/utilities/ai-detector/components/pages/AiDetectorPage.tsx`; `actions/detect.ts`; `components/results/DetectionResultCard.tsx`.
- **AI-DETECTOR-FR-02** Built. The estimate's score is between 0% and 100%, and the verdict is one of three values.
  - Acceptance: the model's reply with a score outside 0 to 1, or an unknown verdict, is refused by the schema and shows the failure message.
  - Source: `types/index.ts` (`AIDetectionResponseSchema`: `ai_score` 0 to 1; `verdict` enum).
- **AI-DETECTOR-FR-03** Built. The checked text is shown again with the flagged phrases marked in place, when at least one matches.
  - Acceptance: a flagged phrase in the text is highlighted; with no match, the marked-text card does not show.
  - Source: `components/results/MarkedTextCard.tsx`; `lib/highlight.ts`.
- **AI-DETECTOR-FR-04** Built. Empty text is refused, and text over 50,000 characters is refused.
  - Acceptance: an empty box shows **Paste the text you want to analyze**; 50,001 characters shows **Maximum 50,000 characters**; no request is sent.
  - Source: `types/index.ts` (`DetectFormSchema`); `AiDetectorPage.tsx` (`submit`).
- **AI-DETECTOR-FR-05** Built. An optional context, up to 2,000 characters, is sent with the check.
  - Acceptance: the context under **Add context (optional)** appears in the model request under **Additional comments**.
  - Source: `actions/detect.ts` (`sections`); `types/index.ts`.
- **AI-DETECTOR-FR-06** Built. The person can rewrite the checked text in a chosen tone, with optional instructions.
  - Acceptance: with a check done, **Humanize and re-check** produces **Rewritten text** with the tone chosen (one of **Conversational**, **Casual**, **Professional**, **Academic**, **Witty**).
  - Source: `actions/humanize.ts`; `components/HumanizeControls.tsx`; `types/index.ts` (`TONE_OPTIONS`).
- **AI-DETECTOR-FR-07** Built. The rewrite uses the detector's notes as feedback.
  - Acceptance: the feedback sent has one **Flagged:** line per flagged pattern and one **Suggested:** line per change, within 5,000 characters.
  - Source: `types/index.ts` (`formatDetectionFeedback`); `hooks/useAiDetectorWizard.ts` (`runRewrite`).
- **AI-DETECTOR-FR-08** Built. Every rewrite is checked again automatically, and the before and after scores are compared.
  - Acceptance: after the rewrite, the re-check runs and **ScoreComparison** shows the headline and both bars; if the re-check did not run, **Check the rewrite** is offered.
  - Source: `hooks/useAiDetectorWizard.ts` (`humanize` `onSuccess` runs `recheck`); `pages/AiDetectorResultPanel.tsx`; `components/results/ScoreComparison.tsx`.
- **AI-DETECTOR-FR-09** Built. The comparison says when the change is too small to count.
  - Acceptance: a change of less than 10 points reads **No clear change in the score**.
  - Source: `components/results/ScoreComparison.tsx` (`NOISE_POINTS = 10`).
- **AI-DETECTOR-FR-10** Built. **Rewrite again** improves the latest rewrite using the latest feedback and replaces the rewrite.
  - Acceptance: **Rewrite again** sends the last rewrite as the text and the last re-check (or estimate) as feedback.
  - Source: `hooks/useAiDetectorWizard.ts` (`runRewrite(true)`).
- **AI-DETECTOR-FR-11** Built. The rewrite can be copied, downloaded, or moved back into the text box.
  - Acceptance: **Copy** copies the rewrite; **Download** saves `rewritten-text.md`; **Edit in text box** puts the rewrite into the box.
  - Source: `components/results/RewriteCard.tsx`; `webui/src/features/learning/explainer/components/ResultActions.tsx`.
- **AI-DETECTOR-FR-12** Built. The text, context, tone, instructions and results are kept in this browser and come back after a reload.
  - Acceptance: after a reload, the text box, the estimate, the rewrite and the re-check are still shown.
  - Source: `hooks/useAiDetectorWizard.ts` (`usePersistedState`, `WIZARD_STORAGE_KEY`).
- **AI-DETECTOR-FR-13** Built. Changing the checked text is noticed, and the checked text can be restored.
  - Acceptance: after editing the text, **Text changed since the last check.** shows with **Restore checked text**, which puts back the checked text.
  - Source: `AiDetectorPage.tsx` (`changed`, `Restore checked text`).
- **AI-DETECTOR-FR-14** Built. **Start over** resets the page, after a second tap.
  - Acceptance: the first tap on the reset control shows **Tap again to reset**; the second tap clears the text, the results and the context.
  - Source: `webui/src/features/learning/explainer/components/DraftStatus.tsx`; `hooks/useAiDetectorWizard.ts` (`startOver`).
- **AI-DETECTOR-FR-15** Built. The example text fills the box only when the box is empty.
  - Acceptance: with text typed, **Fill in an example** is disabled and its note says **The example is for an empty text box, so your text is not replaced.**
  - Source: `pages/AiDetectorResultPanel.tsx`.
- **AI-DETECTOR-FR-16** Built. A failed check or rewrite keeps the text and says so.
  - Acceptance: with the model failing, the alert shows **The check did not finish. Your text is kept, so try again.** (or the rewrite message) and the text stays.
  - Source: `actions/detect.ts` (`FAILURE`); `actions/humanize.ts` (`FAILURE`).
- **AI-DETECTOR-FR-17** Built. Each AI step stops after 90 seconds, with the same kept-text message.
  - Acceptance: a model call over 90 seconds returns the failure message; the text is kept.
  - Source: `actions/run.ts` (`ACTION_LIMIT_MS`).
- **AI-DETECTOR-FR-18** Built. AI output is labelled: the rewrite says **Written by AI**, and the estimate says it is a guess, not proof.
  - Acceptance: the rewrite card shows **Written by AI. Check it still says what you mean before you use it.**; the estimate card shows the disclaimer.
  - Source: `components/results/RewriteCard.tsx`; `components/results/DetectionResultCard.tsx`.
- **AI-DETECTOR-FR-19** Built. The app does not use the estimate to accuse anyone, and the page says so.
  - Acceptance: the disclaimer **so don’t use it to accuse anyone** is shown on each estimate.
  - Source: `components/results/DetectionResultCard.tsx`.
- **AI-DETECTOR-FR-20** Built. The AI calls are refused without sign-in and are subject to the per-user AI limit.
  - Acceptance: both actions call `getLlmForCurrentUser`, which checks identity and applies `aiCallLimiter`.
  - Source: `webui/src/features/ai/lib/llm.ts`; `actions/detect.ts`; `actions/humanize.ts`.
- **AI-DETECTOR-FR-21** Partial. The estimate's accuracy is not measured by the app.
  - Acceptance: an evaluation on labelled texts. Not run.
  - Why Partial: the estimate is the model's own; the page warns it is not proof, but no accuracy check exists in the code.
- **AI-DETECTOR-FR-22** Built. Short text is flagged with a caution.
  - Acceptance: under 80 words, the hint says **Short text is very hard to judge, so treat the score with extra caution.**
  - Source: `AiDetectorPage.tsx` (hint); `types/index.ts` (`SHORT_TEXT_WORDS = 80`).

## Non-functional

- **AI-DETECTOR-NFR-01** Built. Touch targets are 44px up to `lg`; the text box is 16px on phones.
  - Acceptance: buttons carry `h-11` below `lg`; the text area text size is base on phones.
  - Source: `AiDetectorPage.tsx`; `webui/src/features/learning/explainer/components/fields.tsx`; `webui/src/app/(authenticated)/general/layout.tsx`.
- **AI-DETECTOR-NFR-02** Built. Language: the interface text is English.
  - Acceptance: the visible strings in the page and result components are English.
  - Source: component files. Whether the prompts set the rewrite's language was not checked further.
- **AI-DETECTOR-NFR-03** Unknown. Retention of the text by the AI model provider is set by the provider. No period is stated in the app.
  - Acceptance: a written statement from the configured provider. Not checked here.
  - Source: none in the repository.
- **AI-DETECTOR-NFR-04** Built. The draft is kept only in this browser; nothing of the text is written to the server by this app.
  - Acceptance: no server write in `actions/detect.ts` or `actions/humanize.ts`; the draft uses local storage.
  - Source: `hooks/useAiDetectorWizard.ts` (`usePersistedState`); the two actions.
