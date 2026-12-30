"use client";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: one sum is shown at a time, chosen by a switch at the top, so a phone does not scroll past three forms to reach a result; the result sits beside the inputs on desktop and comes straight after them on a phone; the debt sum starts from a labelled example and compares the two orders in plain words with a next step to My budget. Typed numbers are kept when you switch sums (the panels stay mounted and are only hidden).

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { growth, growthGap, loan, orderSaving, payoff, type Debt } from "../lib/calc";

type SumId = "payoff" | "loan" | "growth";

const SUMS: { id: SumId; label: string }[] = [
  { id: "payoff", label: "Debts" },
  { id: "loan", label: "Loan" },
  { id: "growth", label: "Savings" },
];

const clamp = (text: string, max: number) => Math.min(max, Math.max(0, Number(text) || 0));
const money = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });
const isNegative = (text: string) => text.trim() !== "" && (Number.isNaN(Number(text)) || Number(text) < 0);

const BUDGET_HREF = "/personal/budget";

function Field({ label, value, onChange, className = "" }: { label: string; value: string; onChange: (value: string) => void; className?: string }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const invalid = isNegative(value);
  return (
    <div className={`space-y-1 ${className}`}>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        className="h-11"
        value={value}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? hintId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {invalid && (
        <p id={hintId} className="text-xs text-destructive">
          Enter 0 or more. Negative numbers are counted as 0.
        </p>
      )}
    </div>
  );
}

/** Inputs on the left (or first on a phone), the result beside them on desktop. */
function Workspace({ inputs, result }: { inputs: ReactNode; result: ReactNode }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <div className="space-y-4">{inputs}</div>
      <aside aria-label="Result" className="rounded-xl border bg-card p-4 lg:sticky lg:top-4">
        {result}
      </aside>
    </div>
  );
}

function NextStep({ children }: { children: string }) {
  return (
    <Link
      href={BUDGET_HREF}
      className="mt-3 flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </Link>
  );
}

function Growth() {
  const [v, set] = useState({ start: "0", monthly: "100", rate: "5", years: "10", fee: "0" });
  const field = (key: keyof typeof v, label: string) => (
    <Field label={label} value={v[key]} onChange={(value) => set((prev) => ({ ...prev, [key]: value }))} />
  );
  const result = growth(clamp(v.start, 1e9), clamp(v.monthly, 1e9), clamp(v.rate, 100), clamp(v.years, 80), clamp(v.fee, 100));
  const gained = growthGap(result);
  return (
    <Workspace
      inputs={
        <section aria-labelledby="growth-title" className="space-y-3 rounded-xl border bg-card p-4">
          <h2 id="growth-title" className="font-semibold">
            Savings growth
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {field("start", "Already saved")}
            {field("monthly", "Added each month")}
            {field("rate", "Yearly rate %")}
            {field("years", "Years")}
            {field("fee", "Yearly fee %")}
          </div>
        </section>
      }
      result={
        <>
          <p className="text-sm text-muted-foreground">Could grow to</p>
          <div role="status">
            <p className="text-3xl font-bold tabular-nums">{money(result.total)}</p>
            <p className="mt-2 text-sm">
              You put in <strong>{money(result.paidIn)}</strong>.{" "}
              {gained >= 0 ? (
                <>
                  <strong>{money(gained)}</strong> of the total is growth.
                </>
              ) : (
                <>
                  The fee means you end <strong>{money(-gained)}</strong> below what you put in.
                </>
              )}
            </p>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">A steady rate is an assumption. Real investments go up and down and can lose money.</p>
          <NextStep>Add this to My budget</NextStep>
        </>
      }
    />
  );
}

function Loan() {
  const [v, set] = useState({ amount: "1000", rate: "20", months: "12" });
  const field = (key: keyof typeof v, label: string) => (
    <Field label={label} value={v[key]} onChange={(value) => set((prev) => ({ ...prev, [key]: value }))} />
  );
  const months = Math.round(clamp(v.months, 600));
  const result = months > 0 ? loan(clamp(v.amount, 1e9), clamp(v.rate, 1000), months) : null;
  return (
    <Workspace
      inputs={
        <section aria-labelledby="loan-title" className="space-y-3 rounded-xl border bg-card p-4">
          <h2 id="loan-title" className="font-semibold">
            What a loan costs
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {field("amount", "Amount borrowed")}
            {field("rate", "Yearly interest %")}
            {field("months", "Months to repay")}
          </div>
        </section>
      }
      result={
        result ? (
          <>
            <p className="text-sm text-muted-foreground">Each month</p>
            <div role="status">
              <p className="text-3xl font-bold tabular-nums">{money(result.monthly)}</p>
              <p className="mt-2 text-sm">
                <strong>{money(result.total)}</strong> in all, of which <strong>{money(result.interest)}</strong> is interest.
              </p>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Fees are not included. Lenders may work out interest differently, so read the agreement.</p>
            <NextStep>Add this to My budget</NextStep>
          </>
        ) : (
          <div role="status">
            <p className="text-sm">Enter at least one month.</p>
          </div>
        )
      }
    />
  );
}

const EMPTY_DEBT = { name: "", balance: "", ratePercent: "", minimum: "" };
const EXAMPLE_DEBTS = [
  { name: "Example card", balance: "1000", ratePercent: "20", minimum: "50" },
  { name: "Example loan", balance: "500", ratePercent: "5", minimum: "25" },
];

const EXAMPLE_EXTRA = "50";

const DEBT_FIELDS = [
  { key: "balance", label: "Still owed" },
  { key: "ratePercent", label: "Yearly interest %" },
  { key: "minimum", label: "Minimum a month" },
] as const;

function Payoff() {
  const [rows, setRows] = useState([EMPTY_DEBT, EMPTY_DEBT]);
  const [extra, setExtra] = useState("0");
  const debts: Debt[] = rows.map((row, index) => ({
    name: row.name.trim() || `Debt ${index + 1}`,
    balance: clamp(row.balance, 1e9),
    ratePercent: clamp(row.ratePercent, 1000),
    minimum: clamp(row.minimum, 1e9),
  }));
  const any = debts.some((debt) => debt.balance > 0);
  const extraAmount = clamp(extra, 1e9);
  const rate = any ? payoff(debts, extraAmount, "rate") : null;
  const balance = any ? payoff(debts, extraAmount, "balance") : null;
  const saved = orderSaving(rate, balance);
  const update = (index: number, patch: Partial<(typeof rows)[number]>) =>
    setRows((current) => current.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  const plans = [
    { method: "rate", title: "Highest interest rate first", plan: rate },
    { method: "balance", title: "Smallest balance first", plan: balance },
  ] as const;

  return (
    <Workspace
      inputs={
        <section aria-labelledby="payoff-title" className="space-y-3 rounded-xl border bg-card p-4">
          <h2 id="payoff-title" className="font-semibold">
            Which debt first?
          </h2>
          <p className="text-sm text-muted-foreground">Nothing here is saved. Do not type account numbers.</p>
          {!any && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed p-3 text-sm">
              <span className="min-w-0 flex-1">Not sure what to type? Try example numbers and change them.</span>
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => {
                  setRows(EXAMPLE_DEBTS.map((row) => ({ ...row })));
                  // An extra payment is what makes the order matter, so the example sets one unless the user already typed one.
                  if (extra === "0") setExtra(EXAMPLE_EXTRA);
                }}
              >
                Try example numbers
              </Button>
            </div>
          )}
          {rows.map((row, index) => (
            <fieldset key={index} className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg border p-3 sm:grid-cols-4">
              <legend className="px-1 text-sm font-medium">Debt {index + 1}</legend>
              <label className="col-span-2 block space-y-1 text-sm sm:col-span-1">
                <span>Name (optional)</span>
                <Input className="h-11" maxLength={40} value={row.name} onChange={(event) => update(index, { name: event.target.value })} />
              </label>
              {DEBT_FIELDS.map(({ key, label }) => (
                <Field
                  key={key}
                  label={label}
                  value={row[key]}
                  onChange={(value) => update(index, { [key]: value })}
                  className={key === "minimum" ? "col-span-2 sm:col-span-1" : ""}
                />
              ))}
            </fieldset>
          ))}
          <Button type="button" variant="outline" className="min-h-11" disabled={rows.length >= 8} onClick={() => setRows([...rows, EMPTY_DEBT])}>
            Add a debt
          </Button>
          <Field label="Extra you can pay each month" value={extra} onChange={setExtra} />
        </section>
      }
      result={
        any ? (
          <div role="status" className="space-y-3 text-sm">
            <p className="font-semibold">Two ways to clear the same debts</p>
            {saved !== null && (
              <p>
                {saved === 0
                  ? "Both orders cost about the same interest."
                  : saved > 0
                    ? <>Highest interest rate first saves <strong>{money(saved)}</strong> in interest.</>
                    : <>Smallest balance first saves <strong>{money(-saved)}</strong> in interest.</>}
              </p>
            )}
            {plans.map(({ method, title, plan }) => (
              <div key={method} className="rounded-lg border p-3">
                <h3 className="font-semibold">{title}</h3>
                {plan ? (
                  <>
                    <p>
                      {plan.months} months, {money(plan.interest)} interest.
                    </p>
                    <p className="text-muted-foreground">Cleared in order: {plan.order.map((item) => `${item.name} (month ${item.month})`).join(", ")}</p>
                  </>
                ) : (
                  <p>These payments never clear the debts. Get free debt advice from an official or charity service.</p>
                )}
              </div>
            ))}
            <p className="text-xs text-muted-foreground">Calculated from the numbers you typed. Lenders may count interest differently.</p>
            <NextStep>Add this to My budget</NextStep>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Type what you owe for a debt and the two orders appear here.</p>
        )
      }
    />
  );
}

export function Calculators() {
  const [current, setCurrent] = useState<SumId>("payoff");
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Nothing on this page is saved, so it is not stored or shared. Type only the numbers you need.</p>
      <div role="group" aria-label="What do you want to work out?" className="grid grid-cols-3 gap-2">
        {SUMS.map((sum) => (
          <button
            key={sum.id}
            type="button"
            aria-pressed={current === sum.id}
            onClick={() => setCurrent(sum.id)}
            className="min-h-11 rounded-lg border px-2 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-[pressed=true]:border-primary aria-[pressed=true]:font-semibold"
          >
            {sum.label}
          </button>
        ))}
      </div>
      {/* Panels stay mounted so typed numbers survive a switch; hidden panels are not read by screen readers. */}
      <div hidden={current !== "payoff"}>
        <Payoff />
      </div>
      <div hidden={current !== "loan"}>
        <Loan />
      </div>
      <div hidden={current !== "growth"}>
        <Growth />
      </div>
    </div>
  );
}
