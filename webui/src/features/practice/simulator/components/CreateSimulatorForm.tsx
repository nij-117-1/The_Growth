"use client";

/**
 * Create a simulator. The learner describes an environment in any field. The model drafts the
 * profile, the learner reviews it, and saving adds it to their active simulators.
 */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import { createSimulatorAction, draftSimulatorAction } from "../actions";
import type { ActionResult, Simulator, SimulatorFields } from "../types";

const REQUEST_FAILED = "The request did not finish. Check your connection and try again.";

interface CreateSimulatorFormProps {
  onSaved: (simulator: Simulator) => void;
  onClose: () => void;
}

const EXAMPLE_DESCRIPTION =
  "A hospital triage desk on a busy evening. I am the triage nurse. Patients arrive with complaints, I take vitals, ask questions, " +
  "and decide who is seen first. The doctors and the charge nurse respond to my messages.";

export function CreateSimulatorForm({ onSaved, onClose }: CreateSimulatorFormProps) {
  const [description, setDescription] = useState("");
  const [name, setName] = useState("");
  const [draft, setDraft] = useState<SimulatorFields | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Work the user would lose on Close: a typed description or a drafted profile. */
  const hasWork = description.trim().length > 0 || draft !== null;
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const reviewNameRef = useRef<HTMLInputElement>(null);

  // The form and the review swap places, so move focus to the new step instead of losing it to the page.
  useEffect(() => {
    (draft ? reviewNameRef : descriptionRef).current?.focus();
  }, [draft]);

  async function draftIt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await draftSimulatorAction({ description, name }).catch(
      (): ActionResult<SimulatorFields> => ({ ok: false, error: REQUEST_FAILED }),
    );
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDraft(result.data);
    setName(result.data.name);
  }

  async function save() {
    if (!draft) return;
    setBusy(true);
    setError(null);
    const result = await createSimulatorAction({ ...draft, name: name.trim() || draft.name }).catch(
      (): ActionResult<Simulator> => ({ ok: false, error: REQUEST_FAILED }),
    );
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onSaved(result.data);
  }

  return (
    <section aria-label="Create a simulator" className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Create a simulator</h2>
          <p className="text-sm text-muted-foreground">
            Describe any environment you want to practise in: a job, a place, a system, or a situation. Anything goes, not only computing.
          </p>
        </div>
        {hasWork ? (
          <TwoTapButton
            label="Close"
            armedLabel="Tap again to discard this simulator draft"
            onConfirm={onClose}
            disabled={busy}
            className="min-h-11 sm:min-h-9"
          />
        ) : (
          <Button type="button" variant="outline" onClick={onClose} disabled={busy} className="min-h-11 sm:min-h-9">
            Close
          </Button>
        )}
      </div>

      {error ? (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {!draft ? (
        <form onSubmit={draftIt} className="space-y-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Describe the environment</span>
            <textarea
              ref={descriptionRef}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={busy}
              rows={5}
              maxLength={2000}
              placeholder={EXAMPLE_DESCRIPTION}
              aria-describedby="simulator-description-hint"
              className="rounded-md border border-input bg-background p-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
            />
            <span id="simulator-description-hint" className="text-xs text-muted-foreground">
              {description.trim().length < 10 ? "Add at least 10 characters. " : null}
              Say who you are, what happens there, and who or what you deal with.
            </span>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Name (optional)</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={busy}
              maxLength={80}
              placeholder="For example: Triage desk, evening shift"
              className="min-h-11 rounded-md border border-input bg-background px-3 sm:min-h-9"
            />
          </label>
          <p className="text-xs text-muted-foreground">Your description and name are sent to an AI model to draft the simulator.</p>
          <Button type="submit" disabled={busy || description.trim().length < 10} className="min-h-11 sm:min-h-9">
            {busy ? "Drafting the simulator…" : "Draft simulator"}
          </Button>
          {busy ? (
            <p role="status" className="text-sm text-muted-foreground">
              Building the environment rules and roles from your description. This can take a few seconds.
            </p>
          ) : null}
        </form>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Review the draft. Saving adds it to your active simulators. You can turn it off or delete it later.
          </p>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Name</span>
            <input
              ref={reviewNameRef}
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={busy}
              maxLength={80}
              className="min-h-11 rounded-md border border-input bg-background px-3 sm:min-h-9"
            />
          </label>
          <dl className="grid gap-3 text-sm">
            <Field label="Field" value={draft.field} />
            <Field label="Summary" value={draft.summary} markdown />
            <Field label="Your role" value={draft.role} />
            <Field label="How the environment responds" value={draft.environmentRules} markdown />
            <Field label="What it tracks" value={draft.stateGuide} markdown />
            <Field label="Task style" value={draft.taskStyle} markdown />
            <div>
              <dt className="font-medium">Example inputs</dt>
              <dd>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                  {draft.exampleInputs.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={save} disabled={busy} className="min-h-11 sm:min-h-9">
              {busy ? "Saving…" : "Save to my simulators"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDraft(null)}
              disabled={busy}
              className="min-h-11 sm:min-h-9"
            >
              Edit description
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

/** `markdown` is for AI-drafted text. Plain fields (name, role) stay as typed. */
function Field({ label, value, markdown = false }: { label: string; value: string; markdown?: boolean }) {
  return (
    <div>
      <dt className="font-medium">{label}</dt>
      {markdown ? (
        <dd className="text-muted-foreground">
          <MarkdownContent content={value} listen={false} className="text-sm text-muted-foreground" />
        </dd>
      ) : (
        <dd className="whitespace-pre-wrap text-muted-foreground">{value}</dd>
      )}
    </div>
  );
}
