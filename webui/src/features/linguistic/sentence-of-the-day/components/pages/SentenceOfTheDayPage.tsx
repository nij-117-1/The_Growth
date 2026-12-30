// src/features/linguistic/sentence-of-the-day/components/pages/SentenceOfTheDayPage.tsx
/**
 * Sentence of the Day tool page: two options and one button, then the sentence as a small
 * lesson. The day's sentence is stored per user on the server, and earlier ones can be reopened.
 * A "last 7 days" strip under the options shows the days the learner said a sentence from memory.
 */
"use client";

import { useFollowLevel } from "@/features/linguistic/language-profiles/hooks/useFollowLevel";
import { sentenceLevel } from "@/features/linguistic/language-profiles/lib/levels";
import { useCallback, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Quote } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { SelectField } from "@/features/learning/explainer/components/fields";
import { Card, CardContent } from "@/components/ui/card";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import {
  SentenceFormSchema,
  SentenceResponseSchema,
  type SentenceFormValues,
  type SentenceResponse,
} from "../../types";
import { sentenceOfTheDayAction } from "../../actions/generate";
import { markSentencePractisedAction } from "../../actions/practise";
import { SentenceOfTheDayResult } from "../results/SentenceOfTheDayResult";
import { SentenceHistory } from "../results/SentenceHistory";
import { PracticeWeek } from "../results/PracticeWeek";
import { complexityLevelOptions, contextSettingOptions } from "../../lib/options";
import { localDateString } from "../../lib/format";

const STORAGE_KEY = "linguistic.sentence-of-the-day.generate.v1";
const BUSY_LABEL = "Choosing today's sentence…";
const SUBMIT_LABEL = "Get today's sentence";

const DEFAULTS: SentenceFormValues = {
  target_language: "Spanish",
  native_language: "English",
  context_setting: RANDOM_CHOICE,
  complexity_level: RANDOM_CHOICE,
};

// The learner's date is only known in the browser; the server render uses "".
const subscribeNothing = () => () => {};
const readToday = () => localDateString(new Date());
const readServerToday = () => "";
const sameSentence = (a: SentenceResponse, b: SentenceResponse) =>
  a.date === b.date && a.target_sentence === b.target_sentence;

async function requestSentence(values: SentenceFormValues): Promise<SentenceResponse> {
  const response = await sentenceOfTheDayAction({ ...values, today: readToday() });
  if (!response.ok) throw new Error(response.error);
  return response.data;
}

function ExampleSentence() {
  return (
    <div className="space-y-1 rounded-lg bg-muted/50 p-4">
      <p className="text-xs text-muted-foreground">Example (Spanish)</p>
      <p lang="es" className="text-lg font-semibold">Me estás tomando el pelo.</p>
      <p className="text-sm">You’re pulling my leg.</p>
      <p className="text-sm text-muted-foreground">Word for word: you are taking my hair.</p>
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="border-dashed">
      <CardContent className="space-y-3 p-4 sm:p-6">
        <Quote className="h-7 w-7 text-muted-foreground/50" aria-hidden />
        <p className="text-sm font-medium">
          Press “{SUBMIT_LABEL}”. You get one sentence to hear, understand, and remember.
        </p>
        <ExampleSentence />
      </CardContent>
    </Card>
  );
}

interface SentenceOfTheDayPageProps {
  /** The learner's stored sentences, newest first (read on the server). */
  history: SentenceResponse[];
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the recall step ends with a
// "Mark as practised" action that feeds a "last 7 days" strip under the options (a check for a
// day said from memory, a dot for a day with a sentence), and practised sentences are labelled in
// the earlier list. The layout, options and AI wording otherwise follow the shared tool shell.
export function SentenceOfTheDayPage({ history }: SentenceOfTheDayPageProps) {
  // Bumped when a saved entry is reopened, so phones move to the result page.
  const [openedKey, setOpenedKey] = useState(0);
  const router = useRouter();
  const { profile, chosen } = useLanguagePair();
  const today = useSyncExternalStore(subscribeNothing, readToday, readServerToday);
  const persisted = usePersistedForm<SentenceFormValues, SentenceResponse>({
    schema: SentenceFormSchema,
    storageKey: STORAGE_KEY,
    defaults: {
      ...DEFAULTS,
      complexity_level: profile.level ? sentenceLevel(profile.level) : DEFAULTS.complexity_level,
    },
  });
  useFollowLevel("sentence", true, (level) => persisted.form.setValue("complexity_level", sentenceLevel(level)));
  const { setResult } = persisted;
  // An earlier sentence picked from the list.
  const [opened, setOpened] = useState<SentenceResponse | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // A new sentence is stored on the server, so reload the history list too.
  const onSuccess = useCallback(
    (next: SentenceResponse) => {
      setOpened(null);
      setResult(next);
      router.refresh();
    },
    [setResult, router]
  );
  const tool = useToolRequest<SentenceFormValues, SentenceResponse>({ run: requestSentence, onSuccess });

  // A browser draft may come from an older version, so parse it before use.
  const draft = useMemo(() => {
    const parsed = SentenceResponseSchema.safeParse(persisted.result);
    return parsed.success ? parsed.data : null;
  }, [persisted.result]);

  // After a language-pair change, do not show the other language's sentence as the current one.
  const fitsPair = (entry: SentenceResponse) =>
    !chosen ||
    !entry.target_language ||
    entry.target_language.toLowerCase() === profile.targetLanguage.toLowerCase();
  const result = opened ?? (draft && fitsPair(draft) ? draft : history.find(fitsPair)) ?? null;

  const errors = persisted.form.formState.errors;

  // Marks the sentence on screen as said from memory. The copy on screen is updated in place, so
  // the lesson stays where it is; the earlier list is refreshed from the server.
  const [practising, startPractising] = useTransition();
  const [practiseError, setPractiseError] = useState<string | null>(null);
  // The last sentence marked here. Applied to the list at once, so the strip does not wait for the refresh.
  const [marked, setMarked] = useState<SentenceResponse | null>(null);
  function practise(current: SentenceResponse) {
    setPractiseError(null);
    startPractising(async () => {
      const response = await markSentencePractisedAction({
        date: current.date,
        target_sentence: current.target_sentence,
        today,
      });
      if (!response.ok) {
        setPractiseError(response.error);
        return;
      }
      if (!opened && draft && sameSentence(draft, current)) setResult(response.data);
      else setOpened(response.data);
      setMarked(response.data);
      router.refresh();
    });
  }
  const shownHistory = marked
    ? history.map((entry) => (sameSentence(entry, marked) ? marked : entry))
    : history;

  function openEarlier(entry: SentenceResponse) {
    tool.reset();
    setPractiseError(null);
    setOpened(entry);
    setOpenedKey((key) => key + 1);
    resultRef.current?.scrollIntoView({ block: "start" });
    resultRef.current?.focus({ preventScroll: true });
  }

  function forget(action: () => void) {
    tool.reset();
    setPractiseError(null);
    setOpened(null);
    action();
  }

  return (
    <ExplainerPageShell
      showResultKey={openedKey}
      title="Sentence of the Day"
      description="One useful sentence a day in the language you are learning: hear it, guess it, understand it, then say it from memory."
      hasResult={Boolean(result) || history.length > 0}
      resultLabel={result ? "View sentence" : "View earlier sentences"}
      backLabel="Change options"
      busy={tool.isPending}
      busyLabel={BUSY_LABEL}
      onStop={tool.cancel}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={() => forget(persisted.resetDraft)}
          onClear={() => forget(persisted.clearDraft)}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4 lg:mb-0">
          <ToolLanguagePair />
          <SelectField
            label="Situation"
            name="context_setting"
            htmlFor="context_setting"
            control={persisted.form.control}
            options={contextSettingOptions}
            disabled={tool.isPending}
            error={errors.context_setting?.message}
          />
          <SelectField
            label="Level"
            name="complexity_level"
            htmlFor="complexity_level"
            control={persisted.form.control}
            options={complexityLevelOptions}
            disabled={tool.isPending}
            error={errors.complexity_level?.message}
          />
          <p className="text-xs text-muted-foreground">
            The same choices give the same sentence all day. Change one for a different sentence.
            The AI model receives your language pair, the date, these choices, and your active
            study subject if you set one.
          </p>
          <FormActions
            isPending={tool.isPending}
            disabled={!chosen}
            error={tool.error}
            submitLabel={SUBMIT_LABEL}
            submitPendingLabel={BUSY_LABEL}
          />
        </form>
      }
      history={
        <>
          {/* Below lg the empty result page cannot be opened on a first visit, so show the example here. */}
          {!result && history.length === 0 && (
            <div className="lg:hidden">
              <ExampleSentence />
            </div>
          )}
          {today && shownHistory.length > 0 && <PracticeWeek history={shownHistory} today={today} />}
        </>
      }
      result={
        <div className="space-y-4">
          <div ref={resultRef} tabIndex={-1} className="scroll-mt-(--sticky-top) space-y-3 outline-none">
            {result && today && result.date && result.date !== today && (
              <p className="rounded-lg border bg-muted/50 p-3 text-sm text-muted-foreground">
                This sentence is from {result.date}. Press “{SUBMIT_LABEL}” for a new one.
              </p>
            )}
            {result ? (
              <SentenceOfTheDayResult
                key={`${result.date}|${result.target_sentence}`}
                result={result}
                today={today}
                practising={practising}
                practiseError={practiseError}
                onPractise={today ? () => practise(result) : undefined}
              />
            ) : (
              <EmptyState />
            )}
          </div>
          <SentenceHistory entries={shownHistory} current={result} onOpen={openEarlier} disabled={tool.isPending} />
        </div>
      }
    />
  );
}
