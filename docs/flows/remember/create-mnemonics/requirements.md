# Create mnemonics: requirements

Status key: Built, Partial, Not built, Unknown. Checks were done by reading the code.

## Functional

1. **CREATE-MNEMONICS-FR-01** (Built): Facts are turned into one hook per item, an explanation, and a retention plan.
   - Check: with the example "The 8 planets" and Best Fit, the result shows hooks and a "Retention plan" heading.
   - Source: `webui/src/features/learning/memory-helper/lib/generate.ts`; `components/results/MemoryProcessResult.tsx`.

2. **CREATE-MNEMONICS-FR-02** (Built): Topics shorter than 5 characters are refused.
   - Check: a 4-character topic shows "Topic must be at least 5 characters".
   - Source: `types/index.ts` (`MemoryRequestFormSchema`).

3. **CREATE-MNEMONICS-FR-03** (Built): Seven techniques can be chosen; "Best Fit" is the default.
   - Check: the picker lists Best Fit, Method of Loci, Peg Words, Acronyms, Chunking, Storytelling, Keyword Method.
   - Source: `lib/options.ts`; `types/index.ts` (`memoryTechniques`).

4. **CREATE-MNEMONICS-FR-04** (Built): The hooks can be hidden for recall, and shown again.
   - Check: "Test myself" changes the note to "Hooks are hidden. Say each hook from memory, then open its card to check."
   - Source: `MemoryProcessResult.tsx`.

5. **CREATE-MNEMONICS-FR-05** (Built): A result can be saved for revision, and then the app links to the saved set.
   - Check: after Save for revision, "Test yourself on this set" links to `/remember/memory-revision/<id>`.
   - Source: `components/SaveSetButton.tsx`; `webui/src/features/learning/memory-revision/actions/crud.ts` (`saveMemorySetAction`).

6. **CREATE-MNEMONICS-FR-06** (Built): Saving needs an active master subject.
   - Check: with no active subject, Save shows "Choose a master subject first from the Learn page."
   - Source: `memory-revision/actions/crud.ts`.

7. **CREATE-MNEMONICS-FR-07** (Built): Plan steps can be ticked, and the ticks are kept with the saved set.
   - Check: tick a step; after save and reload, the step stays ticked.
   - Source: `components/results/RetentionPlanList.tsx`; `memory-revision/actions/crud.ts` (`setMemorySetProgressAction`).

8. **CREATE-MNEMONICS-FR-08** (Built): The plan can be downloaded as a calendar file, one all-day event per step that has a day or week label.
   - Check: with a start date, "Download calendar (.ics)" downloads a file named `memory-review-<name>.ics`; steps without a label are counted in a note.
   - Source: `components/results/CalendarExport.tsx`; `lib/ics.ts`.

9. **CREATE-MNEMONICS-FR-09** (Built): The form keeps its text across a reload, per subject.
   - Check: type a topic, reload: the text is still there.
   - Source: `MemoryHelperPage.tsx` (`usePersistedForm`, local storage).

10. **CREATE-MNEMONICS-FR-10** (Unknown): The hooks are accurate for the content.
    - Check: a learner compares hooks with their notes; not tested here.
    - Source: none in code; depends on the model.

11. **CREATE-MNEMONICS-FR-11** (Unknown): The layout works on phones.
    - Check: the form and result at 390 px with no horizontal scroll.
    - Source: class names only; not run.

## Non-functional

- **Privacy and AI transparency**: the page tells the learner that the text is sent to the AI model. Partial: the hidden subject context sent with it is not described on the page. Source: `MemoryHelperPage.tsx` (the notice line); `learning/lib/structured.ts`; `master-subject/lib/prompt.ts`.
- **Accessibility**: busy and status text are announced; the plan is an ordered list. Built. Source: `MemoryProcessResult.tsx`, `RetentionPlanList.tsx`.
- **Language**: English text. Built.
- **Retention**: the draft stays in the browser until reset; saved sets follow Spaced Revision's retention. Partial. Source: `MemoryHelperPage.tsx`.
