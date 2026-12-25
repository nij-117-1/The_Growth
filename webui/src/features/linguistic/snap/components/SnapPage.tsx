/** Snap and Learn: take or upload a photo and learn what it says. Nothing about the photo is kept. */
"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Camera, ImageUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { explainPhotoAction } from "../actions/explain";
import { preparePhoto } from "../lib/image";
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

export function SnapPage() {
  const pair = useToolLanguagePair();
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [pickError, setPickError] = useState("");
  const tool = useToolRequest({ run: runSnap });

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
            <img src={photo.url} alt="The photo you chose" className="max-h-72 w-full rounded-lg border border-border object-contain" />
          )}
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
      result={
        tool.data ? (
          <SnapResultView result={tool.data} />
        ) : (
          <EmptyResult
            icon={Camera}
            title="Your photo's text will appear here"
            description="Try a station sign, a lunch menu or a label on a bottle. You get each line with its reading and meaning, words to save, and names for things in the picture."
          />
        )
      }
    />
  );
}
