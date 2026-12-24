"use client";

/**
 * Marks for one document, with undo and background saving. Unsent changes are
 * kept per mark and retried until the server accepts them.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { saveMarks } from "../actions/reader";
import { applyOps } from "../lib/geometry";
import type { Mark, MarkOp } from "../types";

export type SaveState = "saved" | "saving" | "error";

const opId = (op: MarkOp) => (op.type === "put" ? op.mark.id : op.id);

export function useMarks(docId: string, initial: Mark[]) {
  const [marks, setMarks] = useState(initial);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState("");
  const [undoCount, setUndoCount] = useState(0);
  const current = useRef(initial);
  const undoStack = useRef<MarkOp[][]>([]);
  const pending = useRef(new Map<string, MarkOp>());
  const sending = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const flushRef = useRef<() => Promise<void>>(async () => {});

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (sending.current) return;
    sending.current = true;
    while (pending.current.size) {
      const batch = [...pending.current.values()].slice(0, 100);
      batch.forEach((op) => pending.current.delete(opId(op)));
      const result = await saveMarks(docId, batch).catch(() => ({ ok: false as const, error: "No connection." }));
      if (!result.ok) {
        // Put the batch back, without replacing anything newer made meanwhile.
        for (const op of batch) if (!pending.current.has(opId(op))) pending.current.set(opId(op), op);
        sending.current = false;
        setSaveError(result.error);
        setSaveState("error");
        timer.current = window.setTimeout(() => void flushRef.current(), 5000);
        return;
      }
    }
    sending.current = false;
    setSaveState("saved");
  }, [docId]);

  const commit = useCallback((ops: MarkOp[]) => {
    current.current = applyOps(current.current, ops);
    setMarks(current.current);
    for (const op of ops) pending.current.set(opId(op), op);
    setSaveState("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flushRef.current(), 700);
  }, []);

  const apply = useCallback((ops: MarkOp[]) => {
    const inverse = ops.map((op): MarkOp => {
      const before = current.current.find((mark) => mark.id === opId(op));
      return before ? { type: "put", mark: before } : { type: "delete", id: opId(op) };
    });
    undoStack.current = [...undoStack.current.slice(-49), inverse];
    setUndoCount(undoStack.current.length);
    commit(ops);
  }, [commit]);

  const undo = useCallback(() => {
    const ops = undoStack.current.pop();
    if (!ops) return;
    setUndoCount(undoStack.current.length);
    commit(ops);
  }, [commit]);

  /** Saves anything unsent and says whether the server now has every mark. */
  const settle = useCallback(async () => {
    await flush();
    for (let i = 0; i < 50 && sending.current; i++) await new Promise((done) => setTimeout(done, 100));
    return !sending.current && pending.current.size === 0;
  }, [flush]);

  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  useEffect(() => {
    const unsent = () => pending.current.size > 0 || sending.current;
    const onHide = () => void flushRef.current();
    const onLeave = (event: BeforeUnloadEvent) => {
      if (unsent()) event.preventDefault();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onLeave);
      void flushRef.current();
    };
  }, []);

  return { marks, apply, undo, canUndo: undoCount > 0, saveState, saveError, retry: flush, settle };
}
