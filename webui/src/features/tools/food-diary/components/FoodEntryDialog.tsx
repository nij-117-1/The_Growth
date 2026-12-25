// src/features/tools/food-diary/components/FoodEntryDialog.tsx
/**
 * Add or edit one meal, or add a supplement to the shelf. Two steps: give the input (photo and/or
 * text), then review the AI estimate. Every number can be changed before it is saved. The parent
 * remounts this dialog each time it opens, so the state always starts fresh.
 */
"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
import { prepareImageForUpload } from "@/features/tools/lib/prepare-image";
import { localTimeKey } from "../lib/days";
import { buildMealInput, draftFromEstimate, draftFromMeal, NUMBER_FIELDS, supplementDraft, type MealDraft, type NumberKey } from "../lib/draft";
import { analyzeFoodAction, saveMealAction, saveSupplementAction } from "../actions";
import type { DiaryData, MealEntry, Micronutrient, SupplementEntry } from "../types";

interface SupplementForm {
  name: string;
  portion: string;
  basis: SupplementEntry["basis"];
  notes: string[];
  micronutrients: Micronutrient[];
}

interface FoodEntryDialogProps {
  kind: "meal" | "supplement";
  /** The day a new meal is logged to. */
  day: string;
  editingMeal: MealEntry | null;
  editingSupplement: SupplementEntry | null;
  onClose: () => void;
  /** Called with the saved diary. The day is the day the meal was saved to. */
  onSaved: (diary: DiaryData, day: string) => void;
}

const BASIS_TEXT = {
  label: "Read from the label",
  estimate: "Estimated from typical values",
  mixed: "Label and typical values",
} as const;

export function FoodEntryDialog({ kind, day, editingMeal, editingSupplement, onClose, onSaved }: FoodEntryDialogProps) {
  const editing = kind === "meal" ? editingMeal : editingSupplement;
  const [step, setStep] = useState<"input" | "review">(editing ? "review" : "input");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [portion, setPortion] = useState("");
  const [mealDraft, setMealDraft] = useState<MealDraft | null>(
    kind === "meal" && editingMeal ? draftFromMeal(editingMeal) : null,
  );
  const [supplement, setSupplement] = useState<SupplementForm | null>(
    kind === "supplement" && editingSupplement
      ? { name: editingSupplement.name, portion: editingSupplement.portion_assumed, basis: editingSupplement.basis, notes: editingSupplement.notes, micronutrients: editingSupplement.micronutrients }
      : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"estimate" | "save" | null>(null);

  const isMeal = kind === "meal";
  const title = isMeal ? (editingMeal ? "Edit meal" : "Add a meal") : editingSupplement ? "Edit supplement" : "Add a supplement";

  async function estimate() {
    if (!file && !text.trim()) {
      setError(isMeal ? "Add a photo or type what you ate." : "Add a label photo or type the product name.");
      return;
    }
    setError(null);
    setBusy("estimate");
    try {
      const prepared = file ? await prepareImageForUpload(file) : null;
      const outcome = await analyzeFoodAction(prepared, text, portion, kind);
      if (!outcome.ok) {
        setError(outcome.error);
        return;
      }
      if (outcome.kind === "meal") {
        setMealDraft(draftFromEstimate(outcome.data, file ? "photo" : "text"));
      } else {
        setSupplement({ ...supplementDraft(outcome.data), micronutrients: outcome.data.micronutrients });
      }
      setStep("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read this photo. Try a JPEG or PNG.");
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    setError(null);
    setBusy("save");
    try {
      if (isMeal && mealDraft) {
        const built = buildMealInput(
          mealDraft,
          { day: editingMeal ? editingMeal.day : day, time: editingMeal ? editingMeal.time : localTimeKey(new Date()) },
          { source: mealDraft.source, wasEdited: editingMeal?.edited },
        );
        if (!built.ok) return setError(built.error);
        const result = await saveMealAction(built.input, editingMeal?.id);
        if (!result.ok) return setError(result.error);
        onSaved(result.data.diary, result.data.day);
        return;
      }
      if (!isMeal && supplement) {
        const name = supplement.name.trim();
        if (!name) return setError("Add a name for this supplement.");
        const result = await saveSupplementAction(
          { name, basis: supplement.basis, portion_assumed: supplement.portion.trim(), notes: supplement.notes, micronutrients: supplement.micronutrients },
          editingSupplement?.id,
        );
        if (!result.ok) return setError(result.error);
        onSaved(result.data, day);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && busy === null) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {step === "input"
              ? "Add a photo, type what you had, or both. The estimate comes next, and you can change it."
              : "Check the numbers before you save. They are estimates unless they were read from a label."}
          </DialogDescription>
        </DialogHeader>

        {step === "input" ? (
          <div className="grid gap-4">
            <FileUploadField
              label={isMeal ? "Photo of the meal or label (optional)" : "Photo of the supplement label (optional)"}
              htmlFor="food-photo"
              value={file}
              onChange={setFile}
              disabled={busy !== null}
              hint="A close, well-lit photo works best. The photo is sent to the AI model and not stored."
            />
            <div className="grid gap-1.5">
              <Label htmlFor="food-text">{isMeal ? "What did you eat?" : "Product name or label text"}</Label>
              <Textarea
                id="food-text"
                rows={3}
                maxLength={5000}
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={busy !== null}
                placeholder={isMeal ? "For example: 2 eggs, 1 slice toast, 1 orange" : "For example: Centrum Adults multivitamin"}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="food-portion">{isMeal ? "Portion (optional)" : "Dose (optional)"}</Label>
              <Input
                id="food-portion"
                maxLength={200}
                value={portion}
                onChange={(e) => setPortion(e.target.value)}
                disabled={busy !== null}
                placeholder={isMeal ? "For example: 1 bowl, 200 g" : "For example: 1 tablet"}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Your text and photo go to the AI model you have set up, to make this estimate. Nothing is saved until you press Save.
            </p>
          </div>
        ) : isMeal && mealDraft ? (
          <MealReview draft={mealDraft} onChange={setMealDraft} disabled={busy !== null} />
        ) : supplement ? (
          <SupplementReview form={supplement} onChange={setSupplement} disabled={busy !== null} />
        ) : null}

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          {step === "review" && !editing ? (
            <Button variant="outline" className="min-h-11 lg:min-h-8" onClick={() => setStep("input")} disabled={busy !== null}>
              Back
            </Button>
          ) : (
            <Button variant="outline" className="min-h-11 lg:min-h-8" onClick={onClose} disabled={busy !== null}>
              Cancel
            </Button>
          )}
          {step === "input" ? (
            <Button className="min-h-11 lg:min-h-8" onClick={estimate} disabled={busy !== null}>
              {busy === "estimate" ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden />
                  <span role="status">Estimating…</span>
                </>
              ) : (
                "Estimate"
              )}
            </Button>
          ) : (
            <Button className="min-h-11 lg:min-h-8" onClick={save} disabled={busy !== null}>
              {busy === "save" ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {editing ? "Save changes" : "Save"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MealReview({ draft, onChange, disabled }: { draft: MealDraft; onChange: (d: MealDraft) => void; disabled: boolean }) {
  const setNumber = (key: NumberKey, value: string) => onChange({ ...draft, numbers: { ...draft.numbers, [key]: value } });
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="secondary">{draft.basis === "label" ? "From label" : "AI estimate"}</Badge>
        <span>{BASIS_TEXT[draft.basis]}</span>
        <span aria-hidden>·</span>
        <span>Confidence: {draft.confidence}</span>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="meal-name">Meal</Label>
        <Input id="meal-name" maxLength={120} value={draft.name} onChange={(e) => onChange({ ...draft, name: e.target.value })} disabled={disabled} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="meal-portion">Portion</Label>
        <Input id="meal-portion" maxLength={200} value={draft.portion} onChange={(e) => onChange({ ...draft, portion: e.target.value })} disabled={disabled} />
      </div>
      <fieldset className="grid grid-cols-2 gap-3 sm:grid-cols-3" disabled={disabled}>
        <legend className="sr-only">Nutrients for this meal</legend>
        {NUMBER_FIELDS.map((field) => (
          <div key={field.key} className="grid gap-1.5">
            <Label htmlFor={`meal-${field.key}`}>
              {field.label} <span className="text-muted-foreground">({field.unit})</span>
            </Label>
            <Input
              id={`meal-${field.key}`}
              inputMode="decimal"
              value={draft.numbers[field.key]}
              onChange={(e) => setNumber(field.key, e.target.value)}
            />
          </div>
        ))}
      </fieldset>
      {draft.notes.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {draft.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
      <MicronutrientList items={draft.micronutrients} />
    </div>
  );
}

function SupplementReview({ form, onChange, disabled }: { form: SupplementForm; onChange: (f: SupplementForm) => void; disabled: boolean }) {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="secondary">{form.basis === "label" ? "From label" : "AI estimate"}</Badge>
        <span>Counts toward every day on your shelf.</span>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="supp-name">Name</Label>
        <Input id="supp-name" maxLength={120} value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} disabled={disabled} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="supp-portion">Daily dose</Label>
        <Input id="supp-portion" maxLength={200} value={form.portion} onChange={(e) => onChange({ ...form, portion: e.target.value })} disabled={disabled} />
      </div>
      {form.notes.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {form.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
      <MicronutrientList items={form.micronutrients} />
      <p className="text-xs text-muted-foreground">To change the amounts, remove this supplement and add it again from the label.</p>
    </div>
  );
}

function MicronutrientList({ items }: { items: Micronutrient[] }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">No vitamins or minerals were identified.</p>;
  return (
    <details className="rounded-lg border border-border p-3">
      <summary className="cursor-pointer text-sm font-medium">Vitamins and minerals ({items.length})</summary>
      <ul className="mt-2 grid gap-1 text-sm">
        {items.map((item) => (
          <li key={`${item.name}-${item.unit}`} className="flex justify-between gap-3">
            <span>{item.name}</span>
            <span className="tabular-nums text-muted-foreground">
              {item.amount} {item.unit}
              {item.percent_dv !== null ? ` · ${item.percent_dv}% DV` : ""}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
