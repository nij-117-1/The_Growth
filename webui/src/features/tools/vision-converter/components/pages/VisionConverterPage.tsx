// src/features/tools/vision-converter/components/pages/VisionConverterPage.tsx
/**
 * Vision Converter tool page. Image picker + optional instruction. The image is resized in the
 * browser, then sent to the convert Server Action, which uses the user's model through
 * getLlmForCurrentUser(). The last result is saved per user on the server. The instruction draft
 * is a UI cache in localStorage.
 */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { FileImage } from "lucide-react";
import { toast } from "sonner";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField } from "@/features/learning/explainer/components/fields";
import { FileUploadField } from "../../../components/FileUploadField";
import { clearVisionResultAction, convertImageAction } from "../../actions/convert";
import { prepareImageForModel } from "../../lib/image";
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
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [, startClear] = useTransition();

  const tool = useToolRequest<ConvertPayload, VisionConvertResult>({
    run: async ({ file: uploadFile, instruction: text }) => {
      const image = await prepareImageForModel(uploadFile);
      const input: VisionConvertInput = { image, instruction: text };
      const response = await convertImageAction(input);
      if (!response.ok) throw new Error(response.error);
      return response.data;
    },
    onSuccess: (result) => setMarkdown(result.markdownOutput),
  });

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
      description="Upload an image — a chart, report, whiteboard, or screenshot — and get clean, well-structured Markdown."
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
            onChange={(next) => {
              setFile(next);
              if (next) setFileError(null);
            }}
            error={fileError ?? undefined}
            hint="PNG, JPG, or WEBP. Resized in your browser before it is sent."
            disabled={tool.isPending}
          />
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
          <VisionConverterResult markdown={markdown} />
        ) : (
          <EmptyResult
            icon={FileImage}
            title="No conversion yet"
            description="Upload a photo or screenshot of a table, chart, whiteboard, or report. The converted Markdown appears here, ready to copy or download."
          />
        )
      }
    />
  );
}
