// src/features/practice/interview/components/pages/InterviewPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a real example instead of an empty
// message before the first interview, a per-question progress strip in the session, and a one-press
// "Use my CV" fill from the CV Builder. The form and the saved profiles are otherwise unchanged.
/**
 * Interview Simulator page: setup first, then answer → review for each question, and finally the report.
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useInterviewSession } from "../../hooks/useInterviewSession";
import { useInterviewProfiles } from "../../hooks/useInterviewProfiles";
import type { CvPrefill } from "../../lib/cv-prefill";
import { useSetupDraft } from "../../lib/setup-form";
import type { InterviewProfile } from "../../types/profile";
import { ProfilePanel, type ProfileEditorState } from "../profiles/ProfilePanel";
import { SetupForm } from "../setup/SetupForm";
import { SessionHeader } from "../session/SessionHeader";
import { AnswerStage } from "../session/AnswerStage";
import { InterviewExample } from "../session/InterviewExample";
import { ReviewStage } from "../session/ReviewStage";
import { StageShell } from "../session/StageShell";
import { InterviewReport } from "../results/InterviewReport";

/** The id of the profile picked for the next interview. Survives a reload. */
const SELECTED_PROFILE_KEY = "practice.interview.profile.v1";

/** A job from the application tracker, with notes from a real interview. */
export interface InterviewSeed {
  role: string;
  company: string;
  focus: string;
}

export function InterviewPage({ seed = null, cv = null }: { seed?: InterviewSeed | null; cv?: CvPrefill | null }) {
  const interview = useInterviewSession();
  const draft = useSetupDraft();
  const { state, isPending, pending, error } = interview;
  const profiles = useInterviewProfiles();
  const selected = usePersistedState<string | null>({ key: SELECTED_PROFILE_KEY, initialValue: null });
  const [editor, setEditor] = useState<ProfileEditorState>(null);
  const [replaceArmed, setReplaceArmed] = useState(false);
  const [seedUsed, setSeedUsed] = useState(false);
  const selectedProfile = profiles.profiles?.find((item) => item.id === selected.value) ?? null;
  const watched = draft.form.watch(["candidate_name", "candidate_experience", "candidate_skills"]);
  // The candidate fields differ from the saved profile: the interview uses the edited values.
  const diverged =
    selectedProfile !== null &&
    (((watched[0] ?? "").trim() !== "" && (watched[0] ?? "").trim() !== selectedProfile.name) ||
      (watched[1] ?? "").trim() !== selectedProfile.experience ||
      (watched[2] ?? "").trim() !== selectedProfile.skills);

  /** Copies a profile into the candidate fields of the setup form. */
  const fillCandidate = (profile: InterviewProfile) => {
    const options = { shouldDirty: true, shouldValidate: true };
    draft.form.setValue("candidate_name", profile.name, options);
    draft.form.setValue("candidate_experience", profile.experience, options);
    draft.form.setValue("candidate_skills", profile.skills, options);
  };

  const handleUse = (profile: InterviewProfile) => {
    selected.setValue(profile.id);
    fillCandidate(profile);
  };

  /** Picking the selected profile again unselects it. */
  const handlePick = (profile: InterviewProfile) => {
    if (profile.id === selected.value) selected.setValue(null);
    else handleUse(profile);
  };

  const handleSaved = (saved: InterviewProfile) => {
    const creating = editor?.profile === null;
    setEditor(null);
    if (creating || saved.id === selected.value) handleUse(saved);
  };

  const handleDelete = async (profile: InterviewProfile) => {
    const result = await profiles.remove(profile.id);
    if (!result.ok) {
      profiles.setError(result.error);
      return;
    }
    if (editor?.profile?.id === profile.id) setEditor(null);
    if (selected.value === profile.id) selected.setValue(null);
  };

  const handleStart = (values: Parameters<typeof interview.start>[0]) => {
    // A session in progress is replaced only after a second press.
    if (state && state.stage !== "report" && !replaceArmed) {
      setReplaceArmed(true);
      return;
    }
    setReplaceArmed(false);
    void interview.start(values, { profileId: selectedProfile?.id ?? null, focus: seedUsed ? seed?.focus : null });
  };

  /** Starts a new interview on the same candidate, leaning on the weak areas from the last one. */
  const handlePracticeWeak = (focus: string) => {
    if (!state) return;
    void interview.start(state.setup, { profileId: state.profile_id ?? null, focus });
  };

  /** Creates a profile from a finished interview's details, so its score is kept. */
  const handleSaveHistory = async () => {
    if (!state) return;
    const { setup } = state;
    const result = await profiles.save(null, {
      name: (setup.candidate_name || setup.position_role).slice(0, 200),
      experience: setup.candidate_experience,
      skills: setup.candidate_skills,
    });
    if (!result.ok) {
      profiles.setError(result.error);
      return;
    }
    selected.setValue(result.data.id);
    interview.attachProfile(result.data.id);
  };

  /** Saves the edited candidate details back to the selected profile. */
  const handleUpdateProfile = async () => {
    if (!selectedProfile) return;
    const values = draft.form.getValues();
    const result = await profiles.save(selectedProfile.id, {
      name: values.candidate_name.trim() || selectedProfile.name,
      experience: values.candidate_experience.trim(),
      skills: values.candidate_skills.trim(),
    });
    if (!result.ok) profiles.setError(result.error);
  };

  const busyLabel =
    pending === "question" ? "Writing your next question…" : pending === "review" ? "Scoring your answer…" : undefined;
  const inProgress = state !== null && state.stage !== "report";

  let result: React.ReactNode;
  if (!state) {
    result = <InterviewExample />;
  } else if (state.stage === "report") {
    result = (
      <InterviewReport
        state={state}
        onRestart={interview.reset}
        onPracticeWeak={handlePracticeWeak}
        onProfileUpdated={profiles.replace}
        onSaveHistory={() => void handleSaveHistory()}
        savingHistory={profiles.busy}
      />
    );
  } else {
    let stage: React.ReactNode;
    // "progress" is a step older saved sessions can be on: it shows the same review.
    if ((state.stage === "review" || state.stage === "progress") && state.latest_review) {
      stage = (
        <ReviewStage
          key={state.current_question?.question}
          question={state.current_question}
          review={state.latest_review}
          submittedAnswer={state.current_answer}
          isPending={isPending}
          error={error}
          isLast={state.questions_asked + 1 >= state.setup.max_questions}
          onNext={interview.nextQuestion}
          onReReview={interview.submitAnswer}
        />
      );
    } else if (state.current_question) {
      stage = (
        <AnswerStage
          key={state.current_question.question}
          question={state.current_question}
          answer={state.current_answer}
          onAnswerChange={interview.setAnswer}
          pending={pending}
          error={error}
          onSubmit={interview.submitAnswer}
          onRegenerate={interview.regenerateQuestion}
        />
      );
    } else {
      stage = (
        <StageShell
          step="AI question"
          label={isPending ? "Preparing your question" : "No question yet"}
          error={isPending ? null : error}
          actions={
            isPending ? undefined : (
              <Button type="button" className="h-11 sm:h-11 lg:h-9" onClick={() => interview.regenerateQuestion()}>
                Try again
              </Button>
            )
          }
        >
          <p className="text-sm text-muted-foreground">
            {isPending
              ? "This usually takes a few seconds."
              : "The question could not be written. Your answers so far are kept."}
          </p>
        </StageShell>
      );
    }
    result = (
      <div className="space-y-4">
        <SessionHeader state={state} onEnd={interview.endInterview} />
        {stage}
      </div>
    );
  }

  const setupForm = (
    <SetupForm
      persisted={draft}
      isPending={isPending}
      error={state ? null : error}
      hasSession={inProgress}
      replaceArmed={replaceArmed}
      cv={cv}
      onStart={handleStart}
    />
  );

  const setup = (
    <div className="space-y-4">
      <ProfilePanel
        profiles={profiles.profiles}
        error={profiles.error}
        selectedId={selected.value}
        busy={profiles.busy}
        editor={editor}
        onOpenNew={() => setEditor({ profile: null })}
        onOpenEdit={(profile) => setEditor({ profile })}
        onCloseEditor={() => setEditor(null)}
        onSave={(input) => profiles.save(editor?.profile?.id ?? null, input)}
        onSaved={handleSaved}
        onUse={handlePick}
        onDelete={(profile) => void handleDelete(profile)}
      />
      {diverged && selectedProfile ? (
        <div role="status" className="space-y-2 rounded-lg border border-border bg-muted/50 p-3 text-sm">
          <p>Your background differs from the saved profile “{selectedProfile.name}”.</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-11 sm:h-11 lg:h-8"
              disabled={profiles.busy}
              onClick={() => void handleUpdateProfile()}
            >
              Update profile
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-11 sm:h-11 lg:h-8"
              onClick={() => fillCandidate(selectedProfile)}
            >
              Undo my edits
            </Button>
          </div>
        </div>
      ) : null}
      {seed ? (
        <div role="status" className="space-y-2 rounded-lg border border-border bg-muted/50 p-3 text-sm">
          <p className="break-words">
            {seedUsed
              ? "The job is filled in below, and your interview notes will steer the questions."
              : `Practise again for ${seed.role} at ${seed.company}, using your notes from the real interview.`}
          </p>
          {!seedUsed && (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => {
                const options = { shouldDirty: true, shouldValidate: true };
                draft.form.setValue("position_role", seed.role, options);
                draft.form.setValue("position_company", seed.company, options);
                draft.form.setValue("job_description", "", options);
                setSeedUsed(true);
              }}
            >
              Use these notes
            </Button>
          )}
        </div>
      ) : null}
      {setupForm}
    </div>
  );

  return (
    <ExplainerPageShell
      title="Interview Simulator"
      description="Practise for a real job interview: answer one question at a time, see your score and a stronger answer, then work on your weak spots."
      hasResult={Boolean(state)}
      busy={isPending}
      busyLabel={busyLabel}
      onStop={interview.cancel}
      backLabel="Back to setup"
      resultLabel={inProgress ? "Resume interview" : "View report"}
      headerAction={
        <DraftStatus
          status={draft.status}
          onReset={draft.resetDraft}
          onClear={draft.clearDraft}
          disabled={isPending}
          confirmReset
        />
      }
      form={
        inProgress ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-card p-3 text-sm">
              <p className="font-medium">Interview in progress</p>
              <p className="break-words text-muted-foreground">
                {state.setup.position_role} · {state.setup.position_level} · {state.setup.interview_type.replace(/_/g, " ")}
              </p>
            </div>
            <Disclosure title="Set up a different interview" className="max-lg:[&>summary]:min-h-11">{setup}</Disclosure>
          </div>
        ) : (
          setup
        )
      }
      result={result}
    />
  );
}
