// Adopted design (design-lab, 2026-12-30). Differs on purpose: the chosen photo stays beside its lines in the result, the page names the one step still missing before "Explain photo", the result leads with "What to do" and copies all lines at once, and the empty state shows a worked example instead of only a description.
/** Snap and Learn: take or upload a photo and learn what it says. Nothing about the photo is kept. */
"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Camera, ImageUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { explainPhotoAction } from "../actions/explain";
import { preparePhoto } from "../lib/image";
import { snapNextStep } from "../lib/snap";
import { SnapResultView } from "./SnapResultView";

async function runSnap(photo: File) {
  const form = new FormData();
  form.set("photo", photo);
  const response = await explainPhotoAction(form);
  if (!response.ok) throw new Error(response.error);
  return response.data;
}

function PickPhoto({ label, icon: Icon, camera, disabled, onPick }: {
  label: string;
  icon: typeof Camera;
  camera?: boolean;
  disabled: boolean;
  onPick: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <Button asChild variant="outline" className="h-11 gap-2 focus-within:ring-2 focus-within:ring-ring">
      <label>
        <Icon className="size-4" aria-hidden />
        {label}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture={camera ? "environment" : undefined}
          className="sr-only"
          disabled={disabled}
          onChange={onPick}
        />
      </label>
    </Button>
  );
}

/** What a result looks like, with a made-up sign. It is labelled as an example so nobody mistakes it for their own output. */
function SnapExample() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-4 p-4 text-center sm:p-6">
        <Camera className="size-8 text-muted-foreground/50" aria-hidden />
        <div className="space-y-1">
          <p className="text-sm font-medium">Your photo&apos;s text will appear here</p>
          <p className="mx-auto max-w-sm text-sm text-muted-foreground">
            Try a station sign, a lunch menu or a label on a bottle. You get each line with its reading and meaning, words to save, and names for things in the picture.
          </p>
        </div>
        <div className="w-full max-w-sm space-y-1 rounded-lg border border-border bg-background p-3 text-left">
          <p className="text-xs text-muted-foreground">Example only, not from your photo: a station sign</p>
          <p className="break-words text-lg">Sortie</p>
          <p className="text-sm">Exit</p>
          <p className="text-sm text-muted-foreground">Do: follow this sign to leave the platform.</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function SnapPage() {
  const pair = useToolLanguagePair();
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [pickError, setPickError] = useState("");
  const tool = useToolRequest({ run: runSnap });
  const nextStep = snapNextStep({ pairChosen: pair.chosen, hasPhoto: Boolean(photo) });

  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.url);
  }, [photo]);

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setPickError("");
    tool.reset();
    try {
      const prepared = await preparePhoto(file);
      setPhoto({ file: prepared, url: URL.createObjectURL(prepared) });
    } catch (error) {
      setPhoto(null);
      setPickError(error instanceof Error ? error.message : "This photo could not be opened.");
    }
  }

  return (
    <ExplainerPageShell
      title="Snap and Learn"
      description="Photograph a sign, menu, label or bill. See what each line says, how to read it, and what to do."
      busy={tool.isPending}
      busyLabel="Reading your photo…"
      onStop={tool.cancel}
      hasResult={Boolean(tool.data)}
      backLabel="Another photo"
      form={
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (photo && pair.chosen) tool.execute(photo.file);
          }}
          className="space-y-4"
        >
          <ToolLanguagePair />
          <div className="grid grid-cols-2 gap-2">
            <PickPhoto label="Take photo" icon={Camera} camera disabled={tool.isPending} onPick={pick} />
            <PickPhoto label="Choose file" icon={ImageUp} disabled={tool.isPending} onPick={pick} />
          </div>
          {pickError && (
            <p role="alert" className="text-sm text-destructive">
              {pickError}
            </p>
          )}
          {photo && (
            // A local object URL: next/image cannot optimise it.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.url} alt="The photo you chose" className="max-h-56 w-full rounded-lg border border-border object-contain sm:max-h-72" />
          )}
          {nextStep && !tool.isPending && <p className="text-sm font-medium text-muted-foreground">{nextStep}</p>}
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen || !photo}
            error={tool.error}
            submitLabel="Explain photo"
            submitPendingLabel="Reading…"
            note="The photo and your language pair are sent to an AI model. This app does not save the photo. Cover card numbers, addresses or anything private first."
          />
        </form>
      }
      result={tool.data ? <SnapResultView result={tool.data} photoUrl={photo?.url} /> : <SnapExample />}
    />
  );
}
