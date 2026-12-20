// src/features/practice/joke-coach/components/ModeLayout.tsx
/**
 * Two-column layout for a single Joke Coach mode: form (left) + result (right),
 * with a draft status header and a plain AI notice under the form.
 * `resultFirst` puts the result above the form on phones once there is something to act on.
 */
"use client";

import type { ReactNode } from "react";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { AiNotice } from "./AiNotice";

interface ModeLayoutProps {
  status: "idle" | "saving" | "saved";
  onReset: () => void;
  onClear: () => void;
  disabled: boolean;
  form: ReactNode;
  result: ReactNode;
  resultFirst?: boolean;
}

export function ModeLayout({ status, onReset, onClear, disabled, form, result, resultFirst = false }: ModeLayoutProps) {
  return (
    <div className="space-y-4">
      <DraftStatus status={status} onReset={onReset} onClear={onClear} disabled={disabled} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          {form}
          <AiNotice />
        </div>
        <div className={resultFirst ? "order-first lg:order-none" : undefined}>{result}</div>
      </div>
    </div>
  );
}
