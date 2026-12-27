"use client";
/** "Any other field": remembers the field (same key the exercise screen reads) and opens its tools. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStoredText } from "../../components/useStoredText";
import { LIMITS } from "../../types";

export function FieldForm({ openTools }: { openTools?: boolean }) {
  const [field, setField] = useStoredText("gym.field");
  const [missing, setMissing] = useState(false);
  const router = useRouter();
  return (
    <form
      noValidate
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!openTools) return;
        if (!field.trim()) return setMissing(true);
        router.push("/create/studio/any");
      }}
    >
      <label htmlFor="studio-field" className="block text-sm font-medium">
        {openTools ? "Practising something else? Type any field" : "Your field"}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="studio-field"
          value={field}
          maxLength={LIMITS.field}
          placeholder="e.g. pottery, chess, teaching"
          className="h-11 text-base sm:max-w-sm"
          aria-invalid={missing}
          aria-describedby={missing ? "studio-field-error" : undefined}
          onChange={(event) => {
            setField(event.target.value);
            setMissing(false);
          }}
        />
        {openTools && (
          <Button type="submit" className="h-11 sm:h-11">
            Show my tools
          </Button>
        )}
      </div>
      {missing && (
        <p id="studio-field-error" role="alert" className="text-sm text-destructive">
          Type a field first, for example “pottery”.
        </p>
      )}
    </form>
  );
}
