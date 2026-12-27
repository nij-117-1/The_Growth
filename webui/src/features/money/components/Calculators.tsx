"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { growth, loan, payoff, type Debt } from "../lib/calc";

const clamp = (text: string, max: number) => Math.min(max, Math.max(0, Number(text) || 0));
const money = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block space-y-1 text-sm">
      <span>{label}</span>
      <Input type="number" inputMode="decimal" min={0} step="any" className="h-11" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Growth() {
  const [v, set] = useState({ start: "0", monthly: "100", rate: "5", years: "10", fee: "0" });
  const field = (key: keyof typeof v, label: string) => <Field label={label} value={v[key]} onChange={(value) => set({ ...v, [key]: value })} />;
  const result = growth(clamp(v.start, 1e9), clamp(v.monthly, 1e9), clamp(v.rate, 100), clamp(v.years, 80), clamp(v.fee, 100));
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Savings growth</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {field("start", "Already saved")}
        {field("monthly", "Added each month")}
        {field("rate", "Yearly rate %")}
        {field("years", "Years")}
        {field("fee", "Yearly fee %")}
      </div>
      <p role="status" className="text-sm">
        You put in <strong>{money(result.paidIn)}</strong>. At that rate it would become <strong>{money(result.total)}</strong>.
      </p>
      <p className="text-xs text-muted-foreground">A steady rate is an assumption. Real investments go up and down and can lose money.</p>
    </section>
  );
}

function Loan() {
  const [v, set] = useState({ amount: "1000", rate: "20", months: "12" });
  const field = (key: keyof typeof v, label: string) => <Field label={label} value={v[key]} onChange={(value) => set({ ...v, [key]: value })} />;
  const months = Math.round(clamp(v.months, 600));
  const result = months > 0 ? loan(clamp(v.amount, 1e9), clamp(v.rate, 1000), months) : null;
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">What a loan costs</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {field("amount", "Amount borrowed")}
        {field("rate", "Yearly interest %")}
        {field("months", "Months to repay")}
      </div>
      <p role="status" className="text-sm">
        {result ? (
          <>
            <strong>{money(result.monthly)}</strong> a month, <strong>{money(result.total)}</strong> in all, of which <strong>{money(result.interest)}</strong> is interest.
          </>
        ) : (
          "Enter at least one month."
        )}
      </p>
      <p className="text-xs text-muted-foreground">Fees are not included. Lenders may work out interest differently, so read the agreement.</p>
    </section>
  );
}

const EMPTY_DEBT = { name: "", balance: "", ratePercent: "", minimum: "" };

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
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="font-semibold">Which debt first?</h2>
      <p className="text-sm text-muted-foreground">Nothing here is saved. Do not type account numbers.</p>
      {rows.map((row, index) => (
        <div key={index} className="grid gap-2 sm:grid-cols-4">
          <label className="block space-y-1 text-sm">
            <span>Name of debt {index + 1}</span>
            <Input className="h-11" maxLength={40} value={row.name} onChange={(event) => setRows(rows.map((item, i) => (i === index ? { ...item, name: event.target.value } : item)))} />
          </label>
          {(["balance", "ratePercent", "minimum"] as const).map((key) => (
            <Field
              key={key}
              label={{ balance: "Still owed", ratePercent: "Yearly interest %", minimum: "Minimum a month" }[key]}
              value={row[key]}
              onChange={(value) => setRows(rows.map((item, i) => (i === index ? { ...item, [key]: value } : item)))}
            />
          ))}
        </div>
      ))}
      <Button type="button" variant="outline" className="min-h-11" disabled={rows.length >= 8} onClick={() => setRows([...rows, EMPTY_DEBT])}>Add a debt</Button>
      <Field label="Extra you can pay each month" value={extra} onChange={setExtra} />
      {any && (
        <div role="status" className="grid gap-3 sm:grid-cols-2">
          {(["rate", "balance"] as const).map((method) => {
            const plan = payoff(debts, clamp(extra, 1e9), method);
            return (
              <div key={method} className="rounded-lg border p-3 text-sm">
                <h3 className="font-semibold">{method === "rate" ? "Highest interest rate first" : "Smallest balance first"}</h3>
                {plan ? (
                  <>
                    <p>{plan.months} months, {money(plan.interest)} interest.</p>
                    <p className="text-muted-foreground">Cleared in order: {plan.order.map((item) => `${item.name} (month ${item.month})`).join(", ")}</p>
                  </>
                ) : (
                  <p>These payments never clear the debts. Get free debt advice from an official or charity service.</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function Calculators() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Nothing on this page is saved, so it is not stored or shared. Type only the numbers you need.</p>
      <Payoff />
      <Loan />
      <Growth />
    </div>
  );
}
