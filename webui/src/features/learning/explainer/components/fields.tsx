// src/features/learning/explainer/components/fields.tsx
/**
 * Reusable atomic form fields shared across all Explainer tools.
 * Input/Textarea spread RHF registration props; Select/Slider are wrapped in
 * react-hook-form Controller so tool forms stay declarative and consistent.
 */
"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import {
  Controller,
  useWatch,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export interface FieldOption {
  value: string;
  label: string;
}

/** id of the error or hint line under a field. Controls point at it with aria-describedby. */
function messageId(htmlFor: string): string {
  return `${htmlFor}-message`;
}

interface FieldWrapProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

function FieldWrap({ label, htmlFor, error, hint, children }: FieldWrapProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={messageId(htmlFor)} role="alert" className="text-sm text-destructive sm:text-xs">{error}</p>
      ) : hint ? (
        <p id={messageId(htmlFor)} className="text-sm text-muted-foreground sm:text-xs">{hint}</p>
      ) : null}
    </div>
  );
}

interface InputFieldProps extends React.ComponentProps<typeof VoiceInput> {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  /** Opt in to the mic for free-text inputs only. Off by default: this field also holds URLs, numbers and keys. */
  voice?: boolean;
}

export function InputField({
  label,
  htmlFor,
  error,
  hint,
  className,
  voice = false,
  ...props
}: InputFieldProps) {
  return (
    <FieldWrap label={label} htmlFor={htmlFor} error={error} hint={hint}>
      <VoiceInput
        id={htmlFor}
        aria-invalid={!!error}
        aria-describedby={error || hint ? messageId(htmlFor) : undefined}
        voice={voice}
        className={cn("bg-transparent scroll-mb-[var(--form-bar-clearance,6rem)]", className)}
        {...props}
      />
    </FieldWrap>
  );
}

interface TextareaFieldProps extends React.ComponentProps<typeof VoiceTextarea> {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
}

/**
 * Auto-growing textarea (field-sizing-content from the base component), capped
 * at max-h-64 and resizable by the user. Ctrl+Enter (Cmd+Enter on Mac) submits
 * the surrounding form, so long-text tools can be run without reaching for the button.
 */
export function TextareaField({
  label,
  htmlFor,
  error,
  hint,
  className,
  onKeyDown,
  ...props
}: TextareaFieldProps) {
  return (
    <FieldWrap label={label} htmlFor={htmlFor} error={error} hint={hint}>
      <VoiceTextarea
        id={htmlFor}
        aria-invalid={!!error}
        aria-describedby={error || hint ? messageId(htmlFor) : undefined}
        className={cn("min-h-20 max-h-64 resize-y bg-transparent scroll-mb-[var(--form-bar-clearance,6rem)]", className)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        {...props}
      />
    </FieldWrap>
  );
}

interface SelectFieldProps<TFieldValues extends FieldValues> {
  label: string;
  name: Path<TFieldValues>;
  htmlFor: string;
  control: Control<TFieldValues>;
  options: FieldOption[];
  error?: string;
  hint?: string;
  disabled?: boolean;
  placeholder?: string;
}

export function SelectField<TFieldValues extends FieldValues>({
  label,
  name,
  htmlFor,
  control,
  options,
  error,
  hint,
  disabled,
  placeholder = "Select an option",
}: SelectFieldProps<TFieldValues>) {
  return (
    <FieldWrap label={label} htmlFor={htmlFor} error={error} hint={hint}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          // Options are strings, but numeric fields (e.g. num_questions) hold numbers: compare as strings.
          <Select
            value={field.value === undefined || field.value === null ? "" : String(field.value)}
            onValueChange={field.onChange}
            disabled={disabled}
          >
            <SelectTrigger
              id={htmlFor}
              className="w-full scroll-mb-[var(--form-bar-clearance,6rem)]"
              aria-invalid={!!error}
              aria-describedby={error || hint ? messageId(htmlFor) : undefined}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </FieldWrap>
  );
}

const CUSTOM_VALUE = "__custom__";

interface CustomSelectFieldProps<TFieldValues extends FieldValues> {
  label: string;
  name: Path<TFieldValues>;
  htmlFor: string;
  control: Control<TFieldValues>;
  options: FieldOption[];
  error?: string;
  hint?: string;
  disabled?: boolean;
  placeholder?: string;
  customLabel?: string;
  customPlaceholder?: string;
}

/**
 * Select field with an extra "Other / Custom" option. Picking it reveals a
 * text input so users can submit arbitrary values (the API accepts any string).
 */
export function CustomSelectField<TFieldValues extends FieldValues>({
  label,
  name,
  htmlFor,
  control,
  options,
  error,
  hint,
  disabled,
  placeholder = "Select an option",
  customLabel = "Other / Custom",
  customPlaceholder = "Enter a custom value",
}: CustomSelectFieldProps<TFieldValues>) {
  const [pickedCustom, setPickedCustom] = useState(false);
  const watchedValue = useWatch({ control, name });

  if (
    pickedCustom &&
    watchedValue !== "" &&
    options.some((option) => option.value === watchedValue)
  ) {
    setPickedCustom(false);
  }

  const isPresetValue = (value: string) =>
    value !== "" && options.some((option) => option.value === value);

  return (
    <FieldWrap label={label} htmlFor={htmlFor} error={error} hint={hint}>
      <Controller
        name={name}
        control={control}
        render={({ field }) => {
          const isCustom = pickedCustom || (field.value !== "" && !isPresetValue(field.value));
          return (
            <div className="space-y-2">
              <Select
                value={isCustom ? CUSTOM_VALUE : field.value}
                onValueChange={(value) => {
                  if (value === CUSTOM_VALUE) {
                    setPickedCustom(true);
                    field.onChange("");
                  } else {
                    setPickedCustom(false);
                    field.onChange(value);
                  }
                }}
                disabled={disabled}
              >
                <SelectTrigger
                  id={htmlFor}
                  className="w-full scroll-mb-[var(--form-bar-clearance,6rem)]"
                  aria-invalid={!!error}
                  aria-describedby={error || hint ? messageId(htmlFor) : undefined}
                >
                  <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent>
                  {options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                  <SelectItem value={CUSTOM_VALUE}>{customLabel}</SelectItem>
                </SelectContent>
              </Select>
              {isCustom && (
                <Input
                  className="bg-transparent scroll-mb-[var(--form-bar-clearance,6rem)]"
                  aria-label={`${label}: custom value`}
                  placeholder={customPlaceholder}
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value)}
                  disabled={disabled}
                />
              )}
            </div>
          );
        }}
      />
    </FieldWrap>
  );
}

interface SliderFieldProps<TFieldValues extends FieldValues> {
  label: string;
  name: Path<TFieldValues>;
  htmlFor: string;
  control: Control<TFieldValues>;
  min: number;
  max: number;
  step?: number;
  error?: string;
  disabled?: boolean;
  /** Formats the current slider value, e.g. (value) => `${value} yrs`. */
  formatValue?: (value: number) => string;
}

export function SliderField<TFieldValues extends FieldValues>({
  label,
  name,
  htmlFor,
  control,
  min,
  max,
  step = 1,
  error,
  disabled,
  formatValue = (value) => String(value),
}: SliderFieldProps<TFieldValues>) {
  return (
    <FieldWrap label={label} htmlFor={htmlFor} error={error}>
      <div className="flex items-center gap-3 pt-1">
        <Controller
          name={name}
          control={control}
          render={({ field }) => (
            <>
              <Slider
                id={htmlFor}
                min={min}
                max={max}
                step={step}
                value={[field.value]}
                onValueChange={(values) => field.onChange(values[0])}
                disabled={disabled}
                className="flex-1"
                // The label points at the root span, not the thumb, so name the thumb directly.
                thumbProps={{
                  "aria-label": label,
                  "aria-invalid": !!error,
                  "aria-describedby": error ? messageId(htmlFor) : undefined,
                }}
              />
              <span className="w-16 shrink-0 rounded-md bg-muted px-2 py-1 text-center text-xs font-medium tabular-nums">
                {formatValue(field.value)}
              </span>
            </>
          )}
        />
      </div>
    </FieldWrap>
  );
}
