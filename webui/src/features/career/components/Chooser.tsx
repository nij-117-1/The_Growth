"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { choose, INTERESTS, type Interest, type Option } from "../lib/chooser";
import { SELECT } from "./Targets";

export function Chooser() {
  const [interests, setInterests] = useState<Interest[]>([]);
  const [hours, setHours] = useState(3);
  const [spend, setSpend] = useState(false);
  const [result, setResult] = useState<Option[] | null>(null);

  return (
    <div className="space-y-4">
      <form
        className="space-y-3 rounded-xl border bg-card p-4"
        onChange={() => setResult(null)}
        onSubmit={(event) => {
          event.preventDefault();
          setResult(choose(interests, hours, spend));
        }}
      >
        <fieldset>
          <legend className="text-sm font-medium">What do you like working with?</legend>
          {(Object.keys(INTERESTS) as Interest[]).map((key) => (
            <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                checked={interests.includes(key)}
                onChange={(event) => setInterests(event.target.checked ? [...interests, key] : interests.filter((item) => item !== key))}
              />
              {INTERESTS[key]}
            </label>
          ))}
        </fieldset>
        <label className="block space-y-1 text-sm">
          <span className="block">Hours you have each week</span>
          <select className={SELECT} value={hours} onChange={(event) => setHours(Number(event.target.value))}>
            <option value={3}>About 3</option>
            <option value={5}>5 or more</option>
          </select>
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="size-5 accent-primary" checked={spend} onChange={(event) => setSpend(event.target.checked)} />
          I can spend a little on materials
        </label>
        <Button type="submit" className="min-h-11">Show three to try</Button>
      </form>
      {result && (
        <div role="status" className="grid gap-3 md:grid-cols-3">
          {result.map((option) => (
            <article key={option.name} className="space-y-2 rounded-xl border bg-card p-4">
              <h2 className="font-semibold">{option.name}</h2>
              <p className="text-sm"><strong>One-week trial:</strong> {option.trial}</p>
              <p className="text-xs text-muted-foreground">About {option.hours} hours a week{option.costs ? ", some materials" : ""}.</p>
            </article>
          ))}
        </div>
      )}
      <section className="space-y-2 rounded-xl border bg-card p-4 text-sm">
        <h2 className="font-semibold">Before you decide, check demand and pay where you live</h2>
        <p className="text-muted-foreground">These ideas make no claim about either. These sites cover the US and UK; look for your country&apos;s official careers service.</p>
        <ul>
          {[
            ["O*NET OnLine (US)", "https://www.onetonline.org/"],
            ["Occupational Outlook Handbook (US)", "https://www.bls.gov/ooh/"],
            ["National Careers Service (UK)", "https://nationalcareers.service.gov.uk/"],
          ].map(([title, href]) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center underline underline-offset-4">{title}</a>
            </li>
          ))}
        </ul>
        <p>Then ask one person who does the work for 15 minutes of their time.</p>
        <Link href="/work/career" className="inline-flex min-h-11 items-center underline underline-offset-4">Add the job to my board</Link>
      </section>
    </div>
  );
}
