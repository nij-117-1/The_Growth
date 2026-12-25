"use client";

// src/features/linguistic/language-profiles/components/AddPairDialog.tsx
/** Adds a language pair and makes it the active one. Used by the navbar and the Linguistic page. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { activateLanguageProfileAction, saveLanguageProfileAction } from "../actions";
import { cleanLanguage, DEFAULT_PROFILE, describePair, samePair, validateProfile } from "../lib/profiles";
import { LanguageField } from "./LanguageField";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddPairDialog({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add language pair</DialogTitle>
          <DialogDescription>The new pair is used by every language tool straight away.</DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so the form starts empty each time. */}
        <AddPairForm onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function AddPairForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [nativeLanguage, setNativeLanguage] = useState(DEFAULT_PROFILE.nativeLanguage);
  const [targetLanguage, setTargetLanguage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function add() {
    const pair = { nativeLanguage: cleanLanguage(nativeLanguage), targetLanguage: cleanLanguage(targetLanguage) };
    const name = `${pair.nativeLanguage} to ${pair.targetLanguage}`.slice(0, 100);
    const problem = validateProfile({ ...pair, name });
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const saved = await saveLanguageProfileAction({ id: null, name, ...pair });
    if (!saved.ok) {
      setBusy(false);
      setError(saved.error);
      return;
    }
    const added = saved.data.profiles.find((profile) => samePair(profile, pair));
    const activated = added ? await activateLanguageProfileAction(added.id) : null;
    if (!added || !activated?.ok) {
      setBusy(false);
      setError(activated && !activated.ok ? activated.error : "The pair couldn't be saved. Please try again.");
      return;
    }
    toast.success(`Now using ${describePair(added)}.`);
    router.refresh();
    onDone();
  }

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void add();
      }}
    >
      <LanguageField id="add-pair-native" label="I speak" value={nativeLanguage} onChange={setNativeLanguage} customPlaceholder="e.g. Bengali" disabled={busy} />
      <LanguageField id="add-pair-target" label="I am learning" value={targetLanguage} onChange={setTargetLanguage} customPlaceholder="e.g. Swahili" disabled={busy} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy} className="h-11 w-full">
        {busy ? "Saving…" : "Add and use"}
      </Button>
    </form>
  );
}
