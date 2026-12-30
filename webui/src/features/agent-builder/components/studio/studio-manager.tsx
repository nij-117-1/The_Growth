// src/features/agent-builder/components/studio/studio-manager.tsx
/**
 * List of library items with a form to create a new one. Each row opens the
 * item's editor and version history.
 */
// Adopted design (design-lab, 2026-12-30). Differs on purpose: an empty library offers
// real example cards that fill the create form (nothing is saved until Create), and the
// create form opens from the same bar on phones and desktop.
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useIsPhone } from "@/hooks/usePhoneViewport";
import { cn } from "@/lib/utils";
import type { StudioBody, StudioExample, StudioField, StudioResult, StudioSummary } from "../../lib/studio-config";
import { useUnsavedGuard } from "../../hooks/use-unsaved-guard";
import { useBackLayer } from "../use-back-layer";
import { StudioFieldInput } from "./studio-field";
import { PHONE_FLAT_CARD, revealOnPhone } from "./studio-phone";

interface StudioManagerProps {
  itemLabel: string;
  basePath: string;
  fields: StudioField[];
  items: StudioSummary[];
  create: (body: StudioBody) => Promise<StudioResult>;
  /** Shown while the library is empty. Choosing one fills the form; nothing is saved yet. */
  examples?: StudioExample[];
}

function emptyBody(fields: StudioField[]): StudioBody {
  return Object.fromEntries(fields.map((field) => [field.key, ""]));
}

export function StudioManager({ itemLabel, basePath, fields, items, create, examples = [] }: StudioManagerProps) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const isPhone = useIsPhone();
  const formLayer = useBackLayer(() => setShowForm(false));
  const [values, setValues] = useState<StudioBody>(() => emptyBody(fields));
  const [creating, startCreating] = useTransition();
  const [error, setError] = useState("");
  useUnsavedGuard(!creating && showForm && Object.values(values).some((value) => value.trim()));

  /** Opens the create form, optionally filled from an example. */
  function openForm(seed?: StudioBody) {
    setError("");
    setValues(seed ? { ...emptyBody(fields), ...seed } : emptyBody(fields));
    if (isPhone) formLayer.enter();
    setShowForm(true);
  }

  function submit() {
    setError("");
    startCreating(async () => {
      const result = await create(values);
      if (result.ok) {
        toast.success(`${itemLabel} created`);
        const url = `${basePath}/${result.id}`;
        if (formLayer.isOpen()) router.replace(url);
        else router.push(url);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <>
      {/* A bar in the thumb zone on phones. While the form is open, its own buttons take over. */}
      <div
        className={cn(
          "flex justify-end",
          showForm
            ? "max-md:hidden"
            : "max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:border-t max-md:bg-background max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:max-md:px-6",
        )}
      >
        <Button className="h-11 w-full md:h-8 md:w-auto" onClick={() => {
            if (showForm) return formLayer.leave();
            openForm();
          }}>
          <Plus aria-hidden="true" />
          {showForm ? "Close" : `New ${itemLabel.toLowerCase()}`}
        </Button>
      </div>

      {showForm && (
        <Card ref={revealOnPhone} className={cn("scroll-mt-20", PHONE_FLAT_CARD)}>
          <CardHeader className="max-md:px-0">
            <CardTitle>New {itemLabel.toLowerCase()}</CardTitle>
            <CardDescription>The first save is version 1. Every later save adds a version.</CardDescription>
            <CardAction className="md:hidden">
              <Button type="button" variant="ghost" className="h-11" disabled={creating} onClick={() => formLayer.leave()}>
                <X aria-hidden="true" />
                Close
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="max-md:px-0">
            <form
              className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              {fields.map((field) => (
                <StudioFieldInput
                  key={field.key}
                  field={field}
                  value={values[field.key] ?? ""}
                  disabled={creating}
                  onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
                />
              ))}
              {error && <p role="alert" className="text-sm text-destructive md:col-span-2">{error}</p>}
              <div className="max-md:sticky max-md:bottom-0 max-md:z-10 max-md:border-t max-md:bg-background max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] md:col-span-2">
                <Button type="submit" className="h-11 w-full sm:w-auto md:h-8" disabled={creating}>
                  {creating && <Loader2 className="animate-spin" aria-hidden="true" />}
                  Create {itemLabel.toLowerCase()}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* The bottom margin leaves room for the fixed "New" bar. */}
      <Card className={cn(PHONE_FLAT_CARD, "max-md:mb-14", showForm && "max-md:hidden")}>
        <CardHeader className="max-md:px-0">
          <CardTitle>{itemLabel}s</CardTitle>
          <CardDescription>
            {items.length === 0 ? `No ${itemLabel.toLowerCase()}s yet.` : `${items.length} saved.`}
          </CardDescription>
        </CardHeader>
        {items.length === 0 && (
          <CardContent className="max-md:px-0">
            <div className="space-y-3 rounded-xl border border-dashed border-border p-4 md:p-6">
              <div className="space-y-1">
                <p className="text-sm font-medium">Start from an example</p>
                <p className="text-sm text-muted-foreground">
                  An example fills the form for you to change. Nothing is saved until you press Create {itemLabel.toLowerCase()}.
                </p>
              </div>
              {examples.length > 0 && (
                <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
                  {examples.map((example, index) => (
                    <li key={example.title} className="flex flex-col gap-2 rounded-lg border bg-card p-4">
                      <p id={`studio-example-${index}`} className="font-medium">{example.title}</p>
                      <p className="flex-1 text-sm text-muted-foreground">{example.summary}</p>
                      <Button
                        type="button"
                        variant="outline"
                        aria-describedby={`studio-example-${index}`}
                        className="h-11 w-full md:h-8 md:w-auto md:self-start"
                        onClick={() => openForm(example.body)}
                      >
                        Use this example
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-muted-foreground">Each save keeps an earlier version you can restore.</p>
            </div>
          </CardContent>
        )}
        {items.length > 0 && (
          <CardContent className="max-md:px-0">
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:hidden">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`${basePath}/${item.id}`}
                    className="block space-y-1 rounded-xl border bg-card p-4 active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate font-medium">{item.name}</span>
                      <Badge variant="outline">v{item.versionCount}</Badge>
                    </span>
                    <span className="line-clamp-2 break-words text-sm text-muted-foreground">{item.description || "No description"}</span>
                    <span className="block text-xs text-muted-foreground">{new Date(item.updatedAt).toLocaleString()}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      <Link href={`${basePath}/${item.id}`} className="underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        {item.name}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-md truncate text-muted-foreground">{item.description || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        v{item.versionCount}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(item.updatedAt).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        )}
      </Card>
    </>
  );
}
