// src/features/tools/recipe-finder/components/pages/RecipeFinderPage.tsx
/**
 * What Can I Cook? page. A photo of food items and/or a typed list, plus
 * meal, time, skill, servings, diet, and cuisine preferences. Runs the
 * find-recipes Server Action.
 */
"use client";

import { useState, type FormEvent } from "react";
import { ChefHat } from "lucide-react";
import Link from "next/link";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { Input } from "@/components/ui/input";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { FileUploadField } from "../../../components/FileUploadField";
import { OptionalSection } from "../../../components/OptionalSection";
import { prepareImageForUpload } from "../../../lib/prepare-image";
import { Button } from "@/components/ui/button";
import { findRecipesAction } from "../../actions/find-recipes";
import { foodListText } from "../../lib/food-list";
import { RecipeResults } from "../results/RecipeResults";
import type { RecipeFinderPayload, RecipeFinderResult } from "../../types";

const STORAGE_KEY = "tools.recipe_finder.v1";

interface RecipeDraft {
  items_text: string;
  meal: string;
  max_time: string;
  skill: string;
  servings: string;
  diet: string;
  cuisine: string;
}

const DEFAULT_DRAFT: RecipeDraft = {
  items_text: "",
  meal: "Any meal",
  max_time: "No limit",
  skill: "Everyday cook",
  servings: "2 servings",
  diet: "",
  cuisine: RANDOM_CHOICE,
};

const MEAL_OPTIONS = ["Any meal", "Breakfast", "Lunch", "Dinner", "Snack", "Dessert"];
const TIME_OPTIONS = ["No limit", "Up to 15 minutes", "Up to 30 minutes", "Up to 45 minutes", "Up to 60 minutes"];
const SKILL_OPTIONS = ["Beginner", "Everyday cook", "Confident cook"];
const SERVING_OPTIONS = ["1 serving", "2 servings", "3 servings", "4 servings", "6 servings", "8 servings"];
const CUISINE_OPTIONS = ["Italian", "Mexican", "Indian", "Chinese", "Japanese", "Thai", "Mediterranean", "Middle Eastern"];
const CUISINE_OTHER = "__other__";
// Only fills the food box. The user still presses Find Recipes, which is when anything is sent to the model.
const EXAMPLE_ITEMS = "eggs, spinach, rice, tomatoes, garlic, feta";

// Touch-sized (44px) below lg, the same breakpoint the explainer shell uses for its phone layout.
// Tablets (md to lg) need the md data-size overrides, because the Select base sets its height there.
const SELECT_CLASS = "h-11 w-full md:data-[size=default]:h-11 lg:h-8 lg:data-[size=default]:h-8";
const INPUT_CLASS = "h-11 md:h-11 lg:h-8";
const OPTION_CLASS = "max-lg:min-h-11";

/**
 * Cuisine dropdown: Random (default), presets, and Other / Custom, which reveals a text box.
 * An empty stored value from an older draft shows as Random.
 */
function CuisineField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const [pickedOther, setPickedOther] = useState(false);
  const isPreset = CUISINE_OPTIONS.includes(value);
  const isOther = pickedOther || (value !== "" && value !== RANDOM_CHOICE && !isPreset);
  const shown = isOther ? CUISINE_OTHER : value === "" ? RANDOM_CHOICE : value;

  return (
    <div className="space-y-2">
      <Label htmlFor="recipe_cuisine" className="text-sm font-medium">
        Cuisine preference (optional)
      </Label>
      <Select
        value={shown}
        onValueChange={(next) => {
          if (next === CUISINE_OTHER) {
            setPickedOther(true);
            onChange("");
          } else {
            setPickedOther(false);
            onChange(next);
          }
        }}
        disabled={disabled}
      >
        <SelectTrigger id="recipe_cuisine" className={SELECT_CLASS}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem className={OPTION_CLASS} value={RANDOM_CHOICE}>Random</SelectItem>
          {CUISINE_OPTIONS.map((option) => (
            <SelectItem key={option} className={OPTION_CLASS} value={option}>
              {option}
            </SelectItem>
          ))}
          <SelectItem className={OPTION_CLASS} value={CUISINE_OTHER}>Other / Custom</SelectItem>
        </SelectContent>
      </Select>
      {isOther && (
        <Input
          aria-label="Custom cuisine"
          className={`${INPUT_CLASS} bg-transparent`}
          placeholder="e.g. comfort food"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
        />
      )}
      <p className="text-xs text-muted-foreground">Random picks a cuisine that suits your food.</p>
    </div>
  );
}

function ChoiceField({
  id,
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  options: string[];
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className={SELECT_CLASS}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} className={OPTION_CLASS} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the food check (what the model saw, editable, with
// search again) sits at the top of the results, not in a collapsed list; a shopping list across all recipes; and an
// example list one tap away in the empty form. Everything else keeps the explainer layout and house rules.
export function RecipeFinderPage() {
  const draft = usePersistedState<RecipeDraft>({
    key: `${STORAGE_KEY}.draft`,
    initialValue: DEFAULT_DRAFT,
  });
  const resultState = usePersistedState<RecipeFinderResult | null>({
    key: `${STORAGE_KEY}.result`,
    initialValue: null,
  });
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  // A photo that cannot be read shows under the photo, not under the food list.
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  const tool = useToolRequest<RecipeFinderPayload, RecipeFinderResult>({
    run: async ({ file: uploadFile, items_text, meal, max_time, skill, servings, diet, cuisine }) => {
      const outcome = await findRecipesAction(uploadFile, items_text, {
        meal,
        max_time,
        skill,
        servings,
        diet,
        cuisine,
      });
      if (!outcome.ok) throw new Error(outcome.error);
      return outcome.data;
    },
    onSuccess: resultState.setValue,
  });

  const update = (patch: Partial<RecipeDraft>) => draft.setValue({ ...draft.value, ...patch });

  // Shared by the form submit, "Regenerate" (what is in the form now), and "Search again" (a corrected list).
  const startSearch = async (photo: File | null, itemsText: string) => {
    if (!photo && !itemsText.trim()) {
      setFormError("Add a photo or list the food you have.");
      return;
    }
    setFormError(null);
    setPhotoError(null);
    let prepared: File | null = null;
    if (photo) {
      setPreparing(true);
      try {
        prepared = await prepareImageForUpload(photo);
      } catch (error) {
        setPhotoError(error instanceof Error ? error.message : "Could not read this photo.");
        // On phones the Generate button sits far below the photo field: bring the message into view.
        window.setTimeout(() => {
          document.getElementById("recipe_file-message")?.scrollIntoView({ block: "center" });
        }, 60);
        return;
      } finally {
        setPreparing(false);
      }
    }
    tool.execute({
      file: prepared,
      items_text: itemsText,
      meal: draft.value.meal,
      max_time: draft.value.max_time,
      skill: draft.value.skill,
      servings: draft.value.servings,
      diet: draft.value.diet,
      // An empty cuisine (an Other box left blank) means the same as Random.
      cuisine: draft.value.cuisine.trim() || RANDOM_CHOICE,
    });
  };

  const runSearch = () => startSearch(file, draft.value.items_text);

  // A corrected list replaces the typed list and drops the photo, so the removed items cannot come back from it.
  const searchAgain = (items: string[]) => {
    const text = foodListText(items);
    setFile(null);
    update({ items_text: text });
    void startSearch(null, text);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void runSearch();
  };

  // After a reload the photo is gone, so there may be nothing to run again.
  const canRegenerate = Boolean(file || draft.value.items_text.trim());

  const preferencesSummary = [
    draft.value.servings,
    draft.value.meal !== "Any meal" ? draft.value.meal : null,
    draft.value.max_time !== "No limit" ? draft.value.max_time : null,
    draft.value.cuisine.trim() && draft.value.cuisine !== RANDOM_CHOICE ? draft.value.cuisine.trim() : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const reset = () => {
    draft.setValue(DEFAULT_DRAFT);
    resultState.clear();
    tool.reset();
    setFile(null);
    setFormError(null);
    setPhotoError(null);
  };

  const result = tool.data ?? resultState.value;

  return (
    <ExplainerPageShell
      title="What Can I Cook?"
      description="Decide what to eat with what is already at home, and see the little you would still need to buy."
      hideHeading
      headerAction={
        <DraftStatus
          status={draft.status}
          onReset={reset}
          onClear={reset}
          disabled={tool.isPending}
          confirmReset
        />
      }
      busy={tool.isPending}
      busyLabel="Reading your food and finding recipes…"
      onStop={tool.cancel}
      hasResult={Boolean(resultState.value)}
      form={
        <form onSubmit={handleSubmit} className="space-y-4">
          <FileUploadField
            label="Photo of your food (optional)"
            htmlFor="recipe_file"
            value={file}
            onChange={(next) => {
              setFile(next);
              setPhotoError(null);
              if (next) setFormError(null);
            }}
            hint="A fridge, pantry, or counter photo. PNG, JPG, or WEBP."
            error={photoError ?? undefined}
            disabled={tool.isPending}
          />
          <TextareaField
            label="Or list the food you have"
            htmlFor="recipe_items_text"
            placeholder="e.g. eggs, spinach, rice, tomatoes, garlic, feta"
            value={draft.value.items_text}
            onChange={(event) => update({ items_text: event.target.value })}
            error={formError ?? undefined}
            disabled={tool.isPending}
            hint="Add anything the photo misses, or type the whole list."
          />
          {!draft.value.items_text.trim() && !file && (
            <Button
              type="button"
              variant="link"
              className="h-11 justify-start px-0 lg:h-8"
              disabled={tool.isPending}
              onClick={() => update({ items_text: EXAMPLE_ITEMS })}
            >
              Fill in an example list
            </Button>
          )}
          <InputField
            label="Allergies or diet (optional)"
            htmlFor="recipe_diet"
            placeholder="e.g. vegetarian, gluten-free, no nuts"
            className={INPUT_CLASS}
            value={draft.value.diet}
            onChange={(event) => update({ diet: event.target.value })}
            disabled={tool.isPending}
          />
          <OptionalSection title="Preferences" summary={preferencesSummary} disabled={tool.isPending}>
            <div className="grid gap-4 sm:grid-cols-2">
              <ChoiceField
                id="recipe_meal"
                label="Meal"
                value={draft.value.meal}
                options={MEAL_OPTIONS}
                onChange={(meal) => update({ meal })}
                disabled={tool.isPending}
              />
              <ChoiceField
                id="recipe_time"
                label="Maximum time"
                value={draft.value.max_time}
                options={TIME_OPTIONS}
                onChange={(max_time) => update({ max_time })}
                disabled={tool.isPending}
              />
              <ChoiceField
                id="recipe_skill"
                label="Cooking skill"
                value={draft.value.skill}
                options={SKILL_OPTIONS}
                onChange={(skill) => update({ skill })}
                disabled={tool.isPending}
              />
              <ChoiceField
                id="recipe_servings"
                label="Servings"
                value={draft.value.servings}
                options={SERVING_OPTIONS}
                onChange={(servings) => update({ servings })}
                disabled={tool.isPending}
              />
            </div>
            <CuisineField
              value={draft.value.cuisine}
              onChange={(next) => update({ cuisine: next })}
              disabled={tool.isPending}
            />
          </OptionalSection>
          <FormActions
            isPending={tool.isPending || preparing}
            error={tool.error}
            submitLabel="Find Recipes"
            submitPendingLabel="Finding recipes…"
            note="AI-generated. Your typed food list, photo, and preferences are sent to an AI model. This app does not store the photo."
          />
          <nav aria-label="Cooking" className="flex flex-wrap gap-x-4 text-sm">
            <Link className="inline-flex min-h-11 items-center underline" href="/gym/x/studio-making-cooking">Cooking practice with feedback</Link>
          </nav>
        </form>
      }
      result={
        result ? (
          <RecipeResults
            result={result}
            onRegenerate={canRegenerate ? () => void runSearch() : undefined}
            onSearchAgain={searchAgain}
            busy={tool.isPending || preparing}
          />
        ) : (
          <EmptyResult
            icon={ChefHat}
            title="No recipes yet"
            description="Add a photo or list your food to see what you can cook. For example: eggs, spinach, rice, feta."
          />
        )
      }
    />
  );
}
