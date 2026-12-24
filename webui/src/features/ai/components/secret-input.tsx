"use client";

// src/features/ai/components/secret-input.tsx
/**
 * Masked text field for API keys with a show/hide toggle. The saved key is never
 * sent to the browser, so this only reveals what the user is typing right now.
 */
import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SecretInputProps = Omit<ComponentProps<typeof Input>, "type">;

export function SecretInput({ className, ...props }: SecretInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        autoComplete="new-password"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`h-11 pr-12 text-base md:h-8 md:pr-10 md:text-sm max-lg:pointer-coarse:pr-12 ${className ?? ""}`}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute right-0 top-0 size-11 md:size-8 max-lg:pointer-coarse:size-11"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide API key" : "Show API key"}
        aria-pressed={visible}
      >
        {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </Button>
    </div>
  );
}
