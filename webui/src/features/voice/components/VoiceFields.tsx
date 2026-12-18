// src/features/voice/components/VoiceFields.tsx
/**
 * Drop-in replacements for Textarea and Input that add a mic button inside the field. Same props
 * and ref behaviour as the originals, so they work with react-hook-form's register() too.
 *
 * Use them for free-text fields where someone might want to speak: prompts, answers, notes,
 * search. Keep plain Input/Textarea for passwords, keys, emails, URLs, numbers and dates.
 */
"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { insertSpokenText } from "../lib/field";
import { MicButton } from "./MicButton";

type RefProp<T> = React.Ref<T> | undefined;

function assignRef<T>(ref: RefProp<T>, node: T | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) (ref as React.RefObject<T | null>).current = node;
}

/** Input types that take typed words. Others (password, email, number, date...) never get a mic. */
const TEXT_TYPES = new Set(["text", "search", ""]);

type TextareaProps = React.ComponentProps<"textarea"> & { voice?: boolean; wrapperClassName?: string };

export function VoiceTextarea({ ref, className, wrapperClassName, voice = true, ...props }: TextareaProps) {
  const fieldRef = React.useRef<HTMLTextAreaElement | null>(null);
  const setRef = React.useCallback(
    (node: HTMLTextAreaElement | null) => {
      fieldRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );

  if (!voice) return <Textarea ref={setRef} className={className} {...props} />;

  return (
    <div className={cn("relative w-full", wrapperClassName)}>
      <Textarea ref={setRef} className={cn(className, "pr-11")} {...props} />
      <MicButton
        className="absolute right-1.5 bottom-1.5"
        fieldLabel={props["aria-label"] ?? props.placeholder}
        onText={(text) => {
          if (fieldRef.current) insertSpokenText(fieldRef.current, text);
        }}
      />
    </div>
  );
}

type InputProps = React.ComponentProps<"input"> & { voice?: boolean; wrapperClassName?: string };

export function VoiceInput({ ref, className, wrapperClassName, voice = true, type, ...props }: InputProps) {
  const fieldRef = React.useRef<HTMLInputElement | null>(null);
  const setRef = React.useCallback(
    (node: HTMLInputElement | null) => {
      fieldRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );

  const takesSpeech = voice && TEXT_TYPES.has(type ?? "text");
  if (!takesSpeech) return <Input ref={setRef} type={type} className={className} {...props} />;

  return (
    <div className={cn("relative w-full", wrapperClassName)}>
      <Input ref={setRef} type={type} className={cn(className, "pr-11")} {...props} />
      <MicButton
        className="absolute top-1/2 right-1 -translate-y-1/2"
        fieldLabel={props["aria-label"] ?? props.placeholder}
        onText={(text) => {
          if (fieldRef.current) insertSpokenText(fieldRef.current, text);
        }}
      />
    </div>
  );
}
