// Adopted design (design-lab, 2026-12-30). Differs on purpose: focus presets above the instruction
// (one tap instead of typing), a "Compare with your image" panel on the result for checking the
// Markdown against the source, and the same two-page phone flow as the shared tool shell.
// src/features/utilities/vision-converter/components/pages/VisionConverterPage.tsx
/**
 * Vision Converter tool page. Image picker + optional instruction. The image is resized in the
 * browser, then sent to the convert Server Action, which uses the user's model through
 * getLlmForCurrentUser(). The last result is saved per user on the server. The instruction draft
 * is a UI cache in localStorage.
 */
"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Check, FileImage } from "lucide-react";
import { toast } from "sonner";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField } from "@/features/learning/explainer/components/fields";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
import { clearVisionResultAction, convertImageAction } from "../../actions/convert";
import { prepareImageForModel } from "../../lib/image";
import { INSTRUCTION_PRESETS, presetFor } from "../../lib/presets";
import { DEFAULT_INSTRUCTION, INSTRUCTION_MAX } from "../../lib/validate";
import { VisionConverterResult } from "../results/VisionConverterResult";
import type { VisionConvertInput, VisionConvertResult } from "../../types";

const STORAGE_KEY = "tools.vision-converter.v1";

interface VisionConverterPageProps {
  /** The signed-in user's last saved Markdown, loaded on the server. */
  initialMarkdown: string | null;
}

interface ConvertPayload {
  file: File;
  instruction: string;
}

export function VisionConverterPage({ initialMarkdown }: VisionConverterPageProps) {
  const instruction = usePersistedState<string>({
    key: `${STORAGE_KEY}.instruction`,
    initialValue: DEFAULT_INSTRUCTION,
  });
  const [markdown, setMarkdown] = useState<string | null>(initialMarkdown);
  // The image that produced the shown result. Kept only in this page session, so a reload loses it.
  const [convertedFrom, setConvertedFrom] = useState<File | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [, startClear] = useTransition();
  const activePreset = presetFor(instruction.value);

  const tool = useToolRequest<ConvertPayload, VisionConvertResult>({
    run: async ({ file: uploadFile, instruction: text }) => {
      const image = await prepareImageForModel(uploadFile);
      const input: VisionConvertInput = { image, instruction: text };
      const response = await convertImageAction(input);
      if (!response.ok) throw new Error(response.error);
      setConvertedFrom(uploadFile);
      return response.data;
    },
    onSuccess: (result) => {
      setMarkdown(result.markdownOutput);
      if (!result.saved) toast.error("The result could not be saved. Copy or download it before you leave.");
    },
  });

  const chooseFile = (next: File | null) => {
    if (next && !next.type.startsWith("image/")) {
      setFileError("That file is not an image. Choose a PNG, JPG, or WEBP.");
      return;
    }
    setFile(next);
    if (next) setFileError(null);
  };

  // Screenshots are usually on the clipboard: Ctrl+V picks the image without saving a file first.
  useEffect(() => {
    if (tool.isPending) return;
    const handlePaste = (event: ClipboardEvent) => {
      const pasted = Array.from(event.clipboardData?.files ?? []).find((item) => item.type.startsWith("image/"));
      if (!pasted) return; // text pastes go to the focused field as usual
      event.preventDefault();
      setFile(pasted);
      setFileError(null);
      toast.success("Image pasted. Press Convert to Markdown.");
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [tool.isPending]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!file) {
      setFileError("Choose an image to convert first.");
      return;
    }
    setFileError(null);
    tool.execute({ file, instruction: instruction.value });
  };

  // "Reset" only restores the instruction; the saved result is untouched.
  const resetInstruction = () => instruction.setValue(DEFAULT_INSTRUCTION);

  // "Clear" also removes the image and the result saved on the server.
  const reset = () => {
    instruction.setValue(DEFAULT_INSTRUCTION);
    setMarkdown(null);
    setConvertedFrom(null);
    setFile(null);
    setFileError(null);
    tool.reset();
    startClear(async () => {
      const response = await clearVisionResultAction();
      if (!response.ok) toast.error(response.error);
    });
  };

  return (
    <ExplainerPageShell
      title="Vision Converter"
      description="Stop retyping what is in a picture: turn a screenshot, photo of a page, table or whiteboard into Markdown you can copy and edit."
      hideHeading
      hasResult={markdown !== null}
      busy={tool.isPending}
      busyLabel="Preparing and converting your image…"
      headerAction={
        <DraftStatus
          status={instruction.status}
          onReset={resetInstruction}
          onClear={reset}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={handleSubmit} className="space-y-4">
          <FileUploadField
            label="Image"
            htmlFor="vision_file"
            value={file}
            onChange={chooseFile}
            accept="image/png,image/jpeg,image/webp"
            error={fileError ?? undefined}
            hint="PNG, JPG, or WEBP. You can also paste a screenshot with Ctrl+V. Resized in your browser before it is sent."
            disabled={tool.isPending}
          />
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">What to focus on</legend>
            <div className="flex flex-wrap gap-2">
              {INSTRUCTION_PRESETS.map((preset) => {
                const pressed = activePreset?.id === preset.id;
                return (
                  <Button
                    key={preset.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-pressed={pressed}
                    className={cn("h-11 lg:h-8", pressed && "border-primary bg-primary/10 font-semibold text-primary")}
                    disabled={tool.isPending}
                    onClick={() => instruction.setValue(preset.instruction)}
                  >
                    {pressed && <Check className="h-4 w-4" aria-hidden />}
                    {preset.label}
                  </Button>
                );
              })}
            </div>
          </fieldset>
          <InputField
            className="h-11 lg:h-8"
            label="Instruction (optional)"
            hint="Tell the model what to focus on."
            htmlFor="instruction"
            placeholder="e.g. Extract all tables and headings."
            value={instruction.value}
            onChange={(event) => instruction.setValue(event.target.value)}
            maxLength={INSTRUCTION_MAX}
            disabled={tool.isPending}
          />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Convert to Markdown"
            submitPendingLabel="Converting image…"
            note="AI-generated. Your image and instruction are sent to the AI model set up for your account. This app does not keep the image."
          />
        </form>
      }
      result={
        markdown !== null ? (
          <VisionConverterResult markdown={markdown} sourceFile={convertedFrom} />
        ) : (
          <EmptyResult
            icon={FileImage}
            title="No conversion yet"
            description="For example, a photo of a price list becomes a table: | Item | Price |. The Markdown appears here, ready to edit, copy or download."
          />
        )
      }
    />
  );
}
