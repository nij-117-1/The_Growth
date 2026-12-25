// src/features/linguistic/idioms/components/pages/IdiomGeneratorPage.tsx
/**
 * Idioms tool page. Prefilled, localStorage-persisted form wired to the idiom
 * generate Server Action. Learners hear an idiom, practise using it, save it
 * (saved idioms are not repeated), reopen saved lessons, and test their memory.
 */
"use client";

import { useFollowLevel } from "@/features/linguistic/language-profiles/hooks/useFollowLevel";
import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { idiomLevel } from "@/features/linguistic/language-profiles/lib/levels";
import { useCallback, useMemo, useState } from "react";
import type { z } from "zod";
import { useIsPhone } from "@/hooks/usePhoneViewport";
import { MessageSquareQuote } from "lucide-react";
import { toast } from "sonner";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import {
  CustomSelectField,
  SelectField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { IdiomFormSchema, MAX_AVOID, type IdiomLesson } from "../../types";
import { idiomGenerateAction } from "../../actions/generate";
import { IdiomResult } from "../results/IdiomResult";
import { IdiomActions } from "../results/IdiomActions";
import { SavedIdioms } from "../results/SavedIdioms";
import { IdiomPractice } from "../practice/IdiomPractice";
import { proficiencyOptions, themeOptions } from "../../lib/options";
import { useSavedIdioms } from "../../lib/saved";
import { idiomToMarkdown } from "../../lib/format";

type IdiomFormValues = z.infer<typeof IdiomFormSchema>;

const STORAGE_KEY = "linguistic.idioms.generate.v1";
const FORM_ID = "idiom-form";
const EXAMPLE_THEMES = ["Friendship", "Time", "Money"];

const DEFAULTS: IdiomFormValues = {
  target_language: "French",
  native_language: "English",
  user_proficiency: "intermediate",
  theme_or_keyword: RANDOM_CHOICE,
  seed: "",
  custom_user_request: "",
};

export function IdiomGeneratorPage() {
  const isPhone = useIsPhone();
  const saved = useSavedIdioms();
  const pair = useToolLanguagePair();
  const savedLevel = useLanguagePair().profile.level;
  const { remove: removeSavedIdiom, restore: restoreSavedIdiom } = saved;

  // Removing a saved idiom is one tap, so offer Undo rather than a confirm dialog.
  const handleRemoveSaved = useCallback(
    (id: string) => {
      const item = saved.items.find((entry) => entry.id === id);
      removeSavedIdiom(id);
      if (!item) return;
      toast(`Removed "${item.idiom}" from saved`, {
        action: { label: "Undo", onClick: () => restoreSavedIdiom(item) },
      });
    },
    [saved.items, removeSavedIdiom, restoreSavedIdiom]
  );

  const persisted = usePersistedForm<IdiomFormValues, IdiomLesson>({
    schema: IdiomFormSchema,
    storageKey: STORAGE_KEY,
    defaults: { ...DEFAULTS, user_proficiency: savedLevel ? idiomLevel(savedLevel) : DEFAULTS.user_proficiency },
  });
  useFollowLevel("idioms", true, (level) => persisted.form.setValue("user_proficiency", idiomLevel(level)));
  const result = persisted.result;
  // Lessons stored by earlier versions have no language: assume the current pair.
  const resultLanguage = result?.target_language || pair.targetLanguage;

  // Skip what was saved in this language, and the idiom on screen so "Try another" really changes it.
  const avoidIdioms = useMemo(() => {
    const language = pair.targetLanguage.trim().toLowerCase();
    const savedHere = saved.items
      .filter((item) => item.targetLanguage.trim().toLowerCase() === language)
      .map((item) => item.idiom);
    const onScreen =
      result && resultLanguage.trim().toLowerCase() === language ? [result.idiom_in_target_language] : [];
    return [...onScreen, ...savedHere].slice(0, MAX_AVOID);
  }, [saved.items, pair.targetLanguage, result, resultLanguage]);

  const run = useCallback(
    async (values: IdiomFormValues) => {
      const outcome = await idiomGenerateAction({ ...values, avoid_idioms: avoidIdioms });
      if (!outcome.ok) throw new Error(outcome.error);
      return outcome.data;
    },
    [avoidIdioms]
  );
  const tool = useToolRequest<IdiomFormValues, IdiomLesson>({ run, onSuccess: persisted.setResult });

  // Bumped when a saved lesson is reopened, so phones move to the result page.
  const [openedKey, setOpenedKey] = useState(0);

  function openSaved(lesson: IdiomLesson) {
    tool.reset();
    persisted.setResult(lesson);
    setOpenedKey((key) => key + 1);
  }

  // Submitting the real form also shows any validation error, which a direct call would hide.
  function submitForm() {
    (document.getElementById(FORM_ID) as HTMLFormElement | null)?.requestSubmit();
  }

  function tryTheme(theme: string) {
    persisted.form.setValue("theme_or_keyword", theme);
    submitForm();
  }

  const errors = persisted.form.formState.errors;

  return (
    <ExplainerPageShell
      title="Idioms"
      description="Sound more natural: learn one real idiom at a time, hear it, then use it in your own sentence."
      showResultKey={openedKey}
      busy={tool.isPending}
      busyLabel="Finding an idiom…"
      backLabel="Back to form and saved"
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      form={
        <form
          id={FORM_ID}
          onSubmit={persisted.form.handleSubmit(tool.execute)}
          // The starters after the form are phone and tablet only, so drop their gap on desktop.
          className={saved.items.length === 0 ? "space-y-4 lg:mb-0" : "space-y-4"}
        >
          <ToolLanguagePair />
          <SelectField
            label="Your level"
            name="user_proficiency"
            htmlFor="user_proficiency"
            control={persisted.form.control}
            options={proficiencyOptions}
            disabled={tool.isPending}
            error={errors.user_proficiency?.message}
          />
          <CustomSelectField
            label="Theme"
            name="theme_or_keyword"
            htmlFor="theme_or_keyword"
            control={persisted.form.control}
            options={themeOptions}
            disabled={tool.isPending}
            error={errors.theme_or_keyword?.message}
            hint="Random picks for you. Other / Custom lets you type your own."
            customPlaceholder="e.g. Patience"
          />
          <OptionalFields label="More options">
            <TextareaField
              label="Anything special? (optional)"
              htmlFor="custom_user_request"
              placeholder="e.g. make it funny, useful at work"
              disabled={tool.isPending}
              {...persisted.form.register("custom_user_request")}
              error={errors.custom_user_request?.message}
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Get an idiom"
            submitPendingLabel="Finding an idiom…"
            note="Your language pair, level, theme, notes and saved idioms in this language are sent to an AI model."
          />
        </form>
      }
      history={
        <>
          {/* Below lg the empty result page cannot be opened, so offer its one-tap starters here. */}
          {!result && (
            <div className="space-y-2 lg:hidden">
              <p className="text-sm text-muted-foreground">Or start with one tap:</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_THEMES.map((theme) => (
                  <Button
                    key={theme}
                    type="button"
                    variant="outline"
                    className="h-11 md:h-8"
                    disabled={!pair.chosen || tool.isPending}
                    onClick={() => tryTheme(theme)}
                  >
                    Idiom about {theme.toLowerCase()}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <SavedIdioms items={saved.items} onOpen={openSaved} onRemove={handleRemoveSaved} disabled={tool.isPending} />
        </>
      }
      hasResult={Boolean(result)}
      result={
        <div className="space-y-4">
          {result ? (
            <>
              {pair.chosen && resultLanguage !== pair.targetLanguage && (
                <p role="status" className="rounded-lg border bg-muted p-3 text-sm">
                  This lesson is in {resultLanguage}. Your pair is now {pair.targetLanguage}: get a new idiom to switch.
                </p>
              )}
              {/* On phones the actions come after the lesson and stick to the bottom while it is read.
                  The wrapper ends the stickiness before the practice box, so it never covers typing. */}
              <div className="flex flex-col gap-4">
                {(() => {
                  const actions = (
                    <IdiomActions
                      key="actions"
                      isSaved={saved.isSaved(result.idiom_in_target_language, resultLanguage)}
                      disabled={tool.isPending || !pair.chosen}
                      onSave={() => saved.save(result, resultLanguage)}
                      onTryAnother={submitForm}
                      getText={() => idiomToMarkdown(result)}
                      filename={`idiom-${resultLanguage.toLowerCase()}`}
                    />
                  );
                  const lesson = <IdiomResult key="lesson" lesson={result} targetLanguage={resultLanguage} />;
                  return isPhone ? [lesson, actions] : [actions, lesson];
                })()}
              </div>
              <IdiomPractice
                key={`${resultLanguage}:${result.idiom_in_target_language}`}
                idiom={result}
                targetLanguage={resultLanguage}
              />
            </>
          ) : tool.isPending ? null : (
            <Card className="border-dashed">
              <CardContent className="space-y-4 py-8 text-center">
                <MessageSquareQuote className="mx-auto h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                <div className="mx-auto max-w-md space-y-1">
                  <p className="font-medium">Say it like a local</p>
                  <p className="text-sm text-muted-foreground">
                    You get an idiom such as the French “avoir le cafard” (to feel down): its meaning, how to say it,
                    a short dialogue, and a check of your own sentence.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {EXAMPLE_THEMES.map((theme) => (
                    <Button
                      key={theme}
                      type="button"
                      variant="outline"
                      className="h-11 md:h-8"
                      disabled={!pair.chosen}
                      onClick={() => tryTheme(theme)}
                    >
                      Idiom about {theme.toLowerCase()}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      }
    />
  );
}
