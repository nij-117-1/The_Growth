// src/features/practice/interview/components/pages/InterviewPage.tsx
/**
 * Interview Simulator page: setup form first, then the gated loop
 * (question → answer → review → progress) and finally the report.
 * Every AI step waits for an explicit Proceed / Edit / Regenerate.
 */
"use client";

import { useState } from "react";
import { Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useInterviewSession } from "../../hooks/useInterviewSession";
import { useInterviewProfiles } from "../../hooks/useInterviewProfiles";
import { stageLabels } from "../../lib/options";
import { useSetupDraft } from "../../lib/setup-form";
import type { InterviewProfile } from "../../types/profile";
import { ProfilePanel, type ProfileEditorState } from "../profiles/ProfilePanel";
import { SetupForm } from "../setup/SetupForm";
import { SessionHeader } from "../session/SessionHeader";
import { QuestionStage } from "../session/QuestionStage";
import { AnswerStage } from "../session/AnswerStage";
import { ReviewStage } from "../session/ReviewStage";
import { ProgressStage } from "../session/ProgressStage";
import { StageShell } from "../session/StageShell";
import { InterviewReport } from "../results/InterviewReport";

/** The id of the profile picked for the next interview. Survives a reload. */
const SELECTED_PROFILE_KEY = "practice.interview.profile.v1";

export function InterviewPage() {
  const interview = useInterviewSession();
  const draft = useSetupDraft();
  const { state, isPending, pending, error } = interview;
  const profiles = useInterviewProfiles();
  const selected = usePersistedState<string | null>({ key: SELECTED_PROFILE_KEY, initialValue: null });
  const [editor, setEditor] = useState<ProfileEditorState>(null);
  const [gateError, setGateError] = useState<string | null>(null);
  const [replaceArmed, setReplaceArmed] = useState(false);
  const selectedProfile = profiles.profiles?.find((item) => item.id === selected.value) ?? null;
  const watched = draft.form.watch(["candidate_name", "candidate_experience", "candidate_skills"]);
  // The candidate fields differ from the saved profile: the interview uses the edited values.
  const diverged =
    selectedProfile !== null &&
    ((watched[0] ?? "").trim() !== selectedProfile.name ||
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
    setGateError(null);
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
    if (!selectedProfile) {
      setGateError("Pick a candidate profile first, or create one above.");
      return;
    }
    // A session in progress is replaced only after a second press.
    if (state && !replaceArmed) {
      setReplaceArmed(true);
      return;
    }
    setGateError(null);
    setReplaceArmed(false);
    void interview.start(values, { profileId: selectedProfile.id });
  };

  /** Starts a new interview on the same candidate, leaning on the weak areas from the last one. */
  const handlePracticeWeak = (focus: string) => {
    if (!state) return;
    void interview.start(state.setup, { profileId: state.profile_id ?? null, focus });
  };

  /** Saves the edited candidate details back to the selected profile. */
  const handleUpdateProfile = async () => {
    if (!selectedProfile) return;
    const values = draft.form.getValues();
    const result = await profiles.save(selectedProfile.id, {
      name: values.candidate_name.trim(),
      experience: values.candidate_experience.trim(),
      skills: values.candidate_skills.trim(),
    });
    if (!result.ok) profiles.setError(result.error);
  };

  const handleResetAll = () => {
    interview.reset();
    draft.clearDraft();
    setReplaceArmed(false);
  };

  const stageHint = state ? stageLabels[state.stage] : null;
  const busyLabel =
    pending === "question"
      ? "Planning the next question…"
      : pending === "review"
        ? "Scoring your answer…"
        : undefined;

  let result: React.ReactNode;
  if (!state) {
    result = (
      <EmptyResult
        icon={Briefcase}
        title="No interview yet"
        description="Fill in the setup, or keep the sample candidate and role, then press Start interview. Try a 60 min live technical round."
      />
    );
  } else if (state.stage === "report") {
    result = (
      <InterviewReport
        state={state}
        onRestart={interview.reset}
        onPracticeWeak={handlePracticeWeak}
        onProfileUpdated={profiles.replace}
      />
    );
  } else if (state.stage === "question" && state.current_question) {
    result = (
      <div className="space-y-4">
        <SessionHeader state={state} isPending={isPending} onEnd={interview.endInterview} />
        <QuestionStage
          question={state.current_question}
          isPending={pending === "question"}
          error={error}
          onProceed={interview.proceedFromQuestion}
          onRegenerate={interview.regenerateQuestion}
        />
      </div>
    );
  } else if (state.stage === "answer" && state.current_question) {
    result = (
      <div className="space-y-4">
        <SessionHeader state={state} isPending={isPending} onEnd={interview.endInterview} />
        <AnswerStage
          question={state.current_question}
          isPending={pending === "review"}
          error={error}
          onSubmit={interview.submitAnswer}
        />
      </div>
    );
  } else if (state.stage === "review" && state.latest_review) {
    result = (
      <div className="space-y-4">
        <SessionHeader state={state} isPending={isPending} onEnd={interview.endInterview} />
        <ReviewStage
          review={state.latest_review}
          submittedAnswer={state.current_answer}
          isPending={pending === "review"}
          error={error}
          onProceed={interview.proceedFromReview}
          onReReview={interview.submitAnswer}
        />
      </div>
    );
  } else if (state.stage === "progress") {
    result = (
      <div className="space-y-4">
        <SessionHeader state={state} isPending={isPending} onEnd={interview.endInterview} />
        <ProgressStage
          state={state}
          isPending={false}
          error={error}
          onProceed={interview.proceedFromProgress}
          onUndo={interview.undoProgress}
        />
      </div>
    );
  } else {
    result = (
      <div className="space-y-4">
        <SessionHeader state={state} isPending={isPending} onEnd={interview.endInterview} />
        <StageShell
          step="Check"
          label={stageHint ?? "Working"}
          error={isPending ? null : error}
          actions={
            !isPending ? (
              <div className="flex items-center gap-4">
                {state.stage === "question" && (
                  <button
                    type="button"
                    onClick={() => interview.regenerateQuestion()}
                    className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 hover:text-foreground sm:min-h-0"
                  >
                    Try again
                  </button>
                )}
                <TwoTapButton
                  label="Start over"
                  armedLabel="Tap again to discard this interview and clear the setup form"
                  variant="ghost"
                  onConfirm={handleResetAll}
                  className="h-11 px-3 text-sm text-muted-foreground sm:h-8 sm:px-2"
                />
              </div>
            ) : undefined
          }
        >
          <p className="text-sm text-muted-foreground">
            {state.stage === "question"
              ? "The next question could not be planned. Your answers so far are kept. Try again, or start over."
              : "This stage needs data from the previous step. Start over if it does not continue."}
          </p>
        </StageShell>
      </div>
    );
  }

  return (
    <ExplainerPageShell
      title="Interview Simulator"
      description="Run a mock interview: the planner writes each question, you answer, and the review waits for your Proceed before the next question."
      hasResult={Boolean(state)}
      busy={isPending}
      busyLabel={busyLabel}
      onStop={interview.cancel}
      headerAction={
        <DraftStatus
          status={draft.status}
          onReset={() => {
            interview.reset();
            draft.resetDraft();
          }}
          onClear={handleResetAll}
          disabled={isPending}
          confirmReset
        />
      }
      form={
        <div className="space-y-6">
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
            onUse={handleUse}
            onDelete={(profile) => void handleDelete(profile)}
          />
          {diverged && selectedProfile ? (
            <div role="status" className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
              <p>
                These details differ from the saved profile “{selectedProfile.name}”. This interview uses the edited
                details.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-11 sm:h-8"
                  disabled={profiles.busy}
                  onClick={() => void handleUpdateProfile()}
                >
                  Save to profile
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-11 sm:h-8"
                  onClick={() => fillCandidate(selectedProfile)}
                >
                  Revert to profile
                </Button>
              </div>
            </div>
          ) : null}
          <SetupForm
            persisted={draft}
            isPending={pending === "question"}
            error={state ? null : (gateError ?? error)}
            hasSession={Boolean(state)}
            replaceArmed={replaceArmed}
            onStart={handleStart}
          />
        </div>
      }
      result={result}
    />
  );
}
