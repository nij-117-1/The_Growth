// src/features/agent-builder/components/studio/studio-manager.tsx
/**
 * List of library items with a form to create a new one. Each row opens the
 * item's editor and version history.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { StudioBody, StudioField, StudioResult, StudioSummary } from "../../lib/studio-config";
import { useUnsavedGuard } from "../../hooks/use-unsaved-guard";
import { StudioFieldInput } from "./studio-field";

interface StudioManagerProps {
  itemLabel: string;
  basePath: string;
  fields: StudioField[];
  items: StudioSummary[];
  create: (body: StudioBody) => Promise<StudioResult>;
}

function emptyBody(fields: StudioField[]): StudioBody {
  return Object.fromEntries(fields.map((field) => [field.key, ""]));
}

export function StudioManager({ itemLabel, basePath, fields, items, create }: StudioManagerProps) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [values, setValues] = useState<StudioBody>(() => emptyBody(fields));
  const [creating, startCreating] = useTransition();
  const [error, setError] = useState("");
  useUnsavedGuard(!creating && showForm && Object.values(values).some((value) => value.trim()));

  function submit() {
    setError("");
    startCreating(async () => {
      const result = await create(values);
      if (result.ok) {
        toast.success(`${itemLabel} created`);
        router.push(`${basePath}/${result.id}`);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <>
      <div className="flex justify-end">
        <Button className="h-11 w-full sm:w-auto md:h-8" onClick={() => setShowForm((value) => !value)}>
          <Plus aria-hidden="true" />
          {showForm ? "Close" : `New ${itemLabel.toLowerCase()}`}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>New {itemLabel.toLowerCase()}</CardTitle>
            <CardDescription>The first save is version 1. Every later save adds a version.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-4 md:grid-cols-2"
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
              <div className="md:col-span-2">
                <Button type="submit" className="h-11 w-full sm:w-auto md:h-8" disabled={creating}>
                  {creating && <Loader2 className="animate-spin" aria-hidden="true" />}
                  Create {itemLabel.toLowerCase()}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{itemLabel}s</CardTitle>
          <CardDescription>
            {items.length === 0 ? `No ${itemLabel.toLowerCase()}s yet.` : `${items.length} saved.`}
          </CardDescription>
        </CardHeader>
        {items.length === 0 && (
          <CardContent>
            <div className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed p-8 text-center">
              <p className="text-sm font-medium">Nothing saved yet</p>
              <p className="max-w-sm text-xs text-muted-foreground">
                Use the button above to write your first {itemLabel.toLowerCase()}. Each save keeps an earlier version you can restore.
              </p>
            </div>
          </CardContent>
        )}
        {items.length > 0 && (
          <CardContent>
            <ul className="grid gap-3 md:hidden">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`${basePath}/${item.id}`}
                    className="block space-y-1 rounded-lg border p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate font-medium">{item.name}</span>
                      <Badge variant="outline">v{item.versionCount}</Badge>
                    </span>
                    <span className="line-clamp-2 block text-sm text-muted-foreground">{item.description || "No description"}</span>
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
