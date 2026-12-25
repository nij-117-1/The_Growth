"use client";

/**
 * A result list that lives on this device, and on the account only if the person turns that on.
 * `local` is the device list the page already keeps; `toItem` shapes one entry for the account.
 */
import { useEffect, useState } from "react";
import { addHistoryAction, clearHistoryAction, loadHistoryAction, setHistorySavingAction } from "../actions";
import type { HistoryKind } from "../lib/model";

export function useAccountHistory<T extends { id: string }>(kind: HistoryKind, local: T[]) {
  const [on, setOn] = useState(false);
  const [remote, setRemote] = useState<T[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const apply = async (work: () => ReturnType<typeof loadHistoryAction>) => {
    setBusy(true);
    setError("");
    try {
      const result = await work();
      if (!result.ok) return setError(result.error);
      setOn(result.data.on);
      setRemote(result.data.items as T[]);
    } catch {
      setError("Your account history could not be reached. This device's list is kept.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    let live = true;
    loadHistoryAction(kind)
      .then((result) => {
        if (!live || !result.ok) return;
        setOn(result.data.on);
        setRemote(result.data.items as T[]);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [kind]);

  return {
    on,
    busy,
    error,
    items: on ? remote : local,
    setSaving: (next: boolean) => apply(() => setHistorySavingAction(kind, next, local)),
    add: (item: T) => apply(() => addHistoryAction(kind, item)),
    clear: () => apply(() => clearHistoryAction(kind)),
  };
}
