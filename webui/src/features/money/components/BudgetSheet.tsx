"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TwoTapButton } from "@/features/path/map/components/TwoTapButton";
import { deleteMonthAction, saveMonthAction } from "../actions";
import { BUDGET_LIMITS, totals, type Budget } from "../lib/budget";

interface Row {
  id: number;
  kind: "in" | "out";
  label: string;
  amount: string;
}

const STARTER: Omit<Row, "id">[] = [
  { kind: "in", label: "Pay", amount: "" },
  { kind: "out", label: "Rent", amount: "" },
  { kind: "out", label: "Food", amount: "" },
  { kind: "out", label: "Travel", amount: "" },
  { kind: "out", label: "Phone and internet", amount: "" },
];

const rowsFor = (budget: Budget, month: string): Row[] =>
  (budget[month]?.map((line) => ({ ...line, amount: String(line.amount) })) ?? STARTER).map((row, id) => ({ ...row, id }));

export function BudgetSheet({ budget, thisMonth }: { budget: Budget; thisMonth: string }) {
  const [month, setMonth] = useState(thisMonth);
  const [rows, setRows] = useState(() => rowsFor(budget, thisMonth));
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const sum = totals(rows.map((row) => ({ kind: row.kind, amount: Number(row.amount) })));
  const change = (id: number, patch: Partial<Row>) => {
    setMessage(null);
    setRows(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const save = () =>
    startTransition(async () => {
      // Lines with no amount yet are left out.
      const lines = rows.filter((row) => row.amount !== "").map((row) => ({ kind: row.kind, label: row.label, amount: Number(row.amount) }));
      if (!lines.length) return setMessage({ error: true, text: "Add at least one amount first." });
      const result = await saveMonthAction(month, lines).catch(() => null);
      setMessage(result?.ok ? { error: false, text: "Saved." } : { error: true, text: result?.error ?? "Could not reach the server. Try again." });
    });

  const remove = () =>
    startTransition(async () => {
      const result = await deleteMonthAction(month).catch(() => null);
      if (result?.ok) setRows(rowsFor({}, month));
      setMessage(result?.ok ? { error: false, text: "Deleted." } : { error: true, text: result?.error ?? "Could not reach the server. Try again." });
    });

  return (
    <div className="space-y-4 rounded-xl border bg-card p-4">
      <label className="block max-w-xs space-y-1 text-sm">
        <span>Month</span>
        <Input
          type="month"
          className="h-11"
          value={month}
          onChange={(event) => {
            if (!event.target.value) return;
            setMonth(event.target.value);
            setRows(rowsFor(budget, event.target.value));
            setMessage(null);
          }}
        />
      </label>
      {(["in", "out"] as const).map((kind) => (
        <fieldset key={kind} className="space-y-2" disabled={pending}>
          <legend className="font-semibold">{kind === "in" ? "Money in" : "Money out"}</legend>
          {rows.filter((row) => row.kind === kind).map((row, index) => (
            <div key={row.id} className="flex gap-2">
              <Input className="h-11 min-w-0 flex-1" aria-label={`Name of line ${index + 1} in ${kind === "in" ? "money in" : "money out"}`} maxLength={BUDGET_LIMITS.label} value={row.label} onChange={(event) => change(row.id, { label: event.target.value })} />
              <Input className="h-11 w-32" placeholder="e.g. 1200" aria-label={`Amount for ${row.label || "this line"}`} type="number" inputMode="decimal" min={0} step="any" value={row.amount} onChange={(event) => change(row.id, { amount: event.target.value })} />
              <Button type="button" variant="ghost" className="size-11 shrink-0" aria-label={`Remove ${row.label || "line"}`} onClick={() => setRows(rows.filter((item) => item.id !== row.id))}>
                <Trash2 aria-hidden />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={rows.length >= BUDGET_LIMITS.lines}
            onClick={() => setRows([...rows, { id: Math.max(0, ...rows.map((row) => row.id)) + 1, kind, label: "", amount: "" }])}
          >
            Add a line
          </Button>
        </fieldset>
      ))}
      <p role="status" className="text-sm">
        In <strong>{sum.income}</strong>, out <strong>{sum.spent}</strong>, left <strong>{sum.left}</strong>.
        {sum.left < 0 && " More goes out than comes in. Look for one line to reduce, and get free debt advice if bills are at risk."}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" className="min-h-11" disabled={pending} onClick={save}>{pending ? "Saving the month" : "Save this month"}</Button>
        {budget[month] && (
          <TwoTapButton key={month} disabled={pending} confirmLabel={`Tap again to delete the sheet for ${month}`} onConfirm={remove}>
            Delete this month
          </TwoTapButton>
        )}
      </div>
      {message && <p role={message.error ? "alert" : "status"} className={message.error ? "text-sm text-destructive" : "text-sm"}>{message.text}</p>}
      <p className="text-xs text-muted-foreground">
        Only you see this. It is stored with your account and is not sent to the AI. No bank connection: leave out account and card numbers. The budget is shared across all your skills, because it is one budget for your money.
      </p>
    </div>
  );
}
