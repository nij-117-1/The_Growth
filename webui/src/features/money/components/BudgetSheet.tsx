"use client";

import { useState, useTransition } from "react";
import { Copy, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TwoTapButton } from "@/features/path/map/components/TwoTapButton";
import { deleteMonthAction, saveMonthAction } from "../actions";
import { BUDGET_LIMITS, monthLabel, monthSummaries, outgoingShares, sameLines, totals, type Budget, type Line } from "../lib/budget";
import { BudgetSummary } from "./BudgetSummary";
import { SavedMonths } from "./SavedMonths";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the month's totals sit above the lines on phones and beside them on desktop, with a list of saved months and a share bar for each money-out line; "Copy last month" starts a new sheet from the latest saved one; unsaved typing is kept per month when switching months; phone rows stack the name above the amount so names are not cut off. Stored data and server actions are unchanged.

interface Row {
  id: number;
  kind: "in" | "out";
  label: string;
  amount: string;
}

type Message = { error: boolean; text: string };

const STARTER: Omit<Row, "id">[] = [
  { kind: "in", label: "Pay", amount: "" },
  { kind: "out", label: "Rent", amount: "" },
  { kind: "out", label: "Food", amount: "" },
  { kind: "out", label: "Travel", amount: "" },
  { kind: "out", label: "Phone and internet", amount: "" },
];

const rowsFor = (budget: Budget, month: string): Row[] =>
  (budget[month]?.map((line) => ({ ...line, amount: String(line.amount) })) ?? STARTER).map((row, id) => ({ ...row, id }));

/** Lines with no amount yet are left out, as they always were. Labels are trimmed the way the server stores them. */
const linesOf = (rows: Row[]): Line[] =>
  rows.filter((row) => row.amount !== "").map((row) => ({ kind: row.kind, label: row.label.trim(), amount: Number(row.amount) }));

export function BudgetSheet({ budget, thisMonth }: { budget: Budget; thisMonth: string }) {
  const [month, setMonth] = useState(thisMonth);
  // Edited sheets, keyed by month, so switching months does not drop typing. A month not in here shows what is saved.
  const [drafts, setDrafts] = useState<Record<string, Row[]>>({});
  const [message, setMessage] = useState<Message | null>(null);
  const [pending, startTransition] = useTransition();

  const rows = drafts[month] ?? rowsFor(budget, month);
  const setRows = (next: Row[]) => setDrafts((previous) => ({ ...previous, [month]: next }));
  const lines = linesOf(rows);
  const figures = totals(lines);
  const shares = outgoingShares(lines);
  const saved = budget[month];
  const dirty = !sameLines(lines, saved ?? []);
  const typedAny = rows.some((row) => row.amount !== "");
  const latest = monthSummaries(budget).find((item) => item.month !== month);

  const change = (id: number, patch: Partial<Row>) => {
    setMessage(null);
    setRows(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const openMonth = (next: string) => {
    setMonth(next);
    setMessage(null);
  };

  const copyLatest = () => {
    if (!latest || !budget[latest.month]) return;
    const copied = budget[latest.month].map((line, id) => ({ kind: line.kind, label: line.label, amount: String(line.amount), id }));
    setRows(copied);
    setMessage({ error: false, text: `Copied ${monthLabel(latest.month)}. Check the amounts, then save this month.` });
  };

  const save = () =>
    startTransition(async () => {
      const toSave = linesOf(rows);
      if (!toSave.length) return setMessage({ error: true, text: "Add at least one amount first." });
      const result = await saveMonthAction(month, toSave).catch(() => null);
      setMessage(result?.ok ? { error: false, text: "Saved." } : { error: true, text: result?.error ?? "Could not reach the server. Try again." });
    });

  const remove = () =>
    startTransition(async () => {
      const result = await deleteMonthAction(month).catch(() => null);
      if (result?.ok) setDrafts((previous) => Object.fromEntries(Object.entries(previous).filter(([key]) => key !== month)));
      setMessage(result?.ok ? { error: false, text: "Deleted." } : { error: true, text: result?.error ?? "Could not reach the server. Try again." });
    });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <div className="order-2 space-y-4 rounded-xl border bg-card p-4 lg:order-none lg:col-start-1 lg:row-start-1">
        <label className="block max-w-xs space-y-1 text-sm">
          <span className="font-medium">Month</span>
          <Input
            type="month"
            className="h-11"
            value={month}
            onChange={(event) => {
              if (!event.target.value) return;
              openMonth(event.target.value);
            }}
          />
        </label>

        {!saved && !typedAny && (
          <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
            Nothing is saved for {monthLabel(month)} yet. Type what comes in and what goes out. Lines with no amount are left out. Example: pay 1200 and rent 500 leaves 700.
          </p>
        )}

        {latest && !typedAny && (
          <Button type="button" variant="outline" className="min-h-11 gap-2" onClick={copyLatest}>
            <Copy className="size-4" aria-hidden />
            Copy {monthLabel(latest.month)} into this month
          </Button>
        )}

        {(["in", "out"] as const).map((kind) => (
          <fieldset key={kind} className="space-y-2" disabled={pending}>
            <legend className="font-semibold">{kind === "in" ? "Money in" : "Money out"}</legend>
            {rows.filter((row) => row.kind === kind).map((row, index) => (
              <div key={row.id} className="flex flex-wrap gap-2">
                <Input
                  className="h-11 w-full min-w-0 sm:flex-1"
                  aria-label={`Name of line ${index + 1} in ${kind === "in" ? "money in" : "money out"}`}
                  maxLength={BUDGET_LIMITS.label}
                  value={row.label}
                  onChange={(event) => change(row.id, { label: event.target.value })}
                />
                <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
                  <Input
                    className="h-11 min-w-0 flex-1 sm:w-32 sm:flex-none"
                    placeholder="e.g. 1200"
                    aria-label={`Amount for ${row.label || "this line"}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={row.amount}
                    onChange={(event) => change(row.id, { amount: event.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    className="size-11 shrink-0"
                    aria-label={`Remove ${row.label || "line"}`}
                    onClick={() => {
                      setMessage(null);
                      setRows(rows.filter((item) => item.id !== row.id));
                    }}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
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

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" className="min-h-11" disabled={pending} onClick={save}>
            {pending ? "Saving the month" : "Save this month"}
          </Button>
          {dirty && !pending && <span className="text-sm text-muted-foreground">Changes not saved yet.</span>}
          {saved && (
            <TwoTapButton key={month} disabled={pending} confirmLabel={`Tap again to delete the sheet for ${monthLabel(month)}`} onConfirm={remove}>
              Delete this month
            </TwoTapButton>
          )}
        </div>
        {message && (
          <p role={message.error ? "alert" : "status"} className={message.error ? "text-sm text-destructive" : "text-sm"}>
            {message.text}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Only you see this. It is stored with your account and is not sent to the AI. No bank connection: leave out account and card numbers. The budget is shared across all your skills, because it is one budget for your money.
        </p>
      </div>

      {/* On phones this wrapper disappears, so its two panels order against the sheet. On desktop they stack beside it. */}
      <div className="contents lg:col-start-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-4">
        <div className="order-1 lg:order-none">
          <BudgetSummary month={month} figures={figures} shares={shares} />
        </div>
        <div className="order-3 lg:order-none">
          <SavedMonths months={monthSummaries(budget)} current={month} onOpen={openMonth} />
        </div>
      </div>
    </div>
  );
}
