// src/features/utilities/rss/components/manager/FeedFormDialog.tsx
/**
 * Add/Edit dialog for an RSS feed provider. Uses react-hook-form + Zod for
 * validation, a "Test feed" button that previews a candidate URL via the
 * fetchFeedUrlAction server action, and a Switch for enabling the feed.
 */
"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Loader2, PlugZap } from "lucide-react";
import { zodResolver } from "@/lib/zod-resolver";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormSection } from "@/components/ui/form-layout";
import { fetchFeedUrlAction } from "../../actions/fetch";
import { unwrap, errorMessage } from "../../hooks/useRssFeeds";
import { formatInterval } from "../../lib/format";
import { RssFeedInputSchema, type RssFeedConfig, type RssFeedInput } from "../../types";

const REFRESH_OPTIONS = [
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 60, label: "1 hour" },
  { value: 360, label: "6 hours" },
  { value: 720, label: "12 hours" },
  { value: 1440, label: "24 hours" },
] as const;

interface FeedFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  feed?: RssFeedConfig;
  /** Address to prefill when adding a suggested feed. */
  initialUrl?: string;
  busy: boolean;
  /** Resolves to an error message, or null when saved. */
  onSave: (input: RssFeedInput) => Promise<string | null>;
}

interface PreviewState {
  url: string;
  title: string;
  itemCount: number;
  latest: string[];
}

export function FeedFormDialog({ open, onOpenChange, mode, feed, initialUrl, busy, onSave }: FeedFormDialogProps) {
  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    reset,
    formState: { errors },
  } = useForm<RssFeedInput>({
    resolver: zodResolver(RssFeedInputSchema),
    defaultValues: {
      name: "",
      url: "",
      category: "General",
      enabled: true,
      refreshIntervalMinutes: 60,
    },
  });

  const [testing, setTesting] = useState(false);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const currentUrl = useWatch({ control, name: "url" });

  useEffect(() => {
    if (!open) return;
    reset(
      feed
        ? {
            name: feed.name,
            url: feed.url,
            category: feed.category,
            enabled: feed.enabled,
            refreshIntervalMinutes: feed.refreshIntervalMinutes,
          }
        : {
            name: "",
            url: initialUrl ?? "",
            category: "General",
            enabled: true,
            refreshIntervalMinutes: 60,
          }
    );
  }, [open, feed, initialUrl, reset]);

  const handleOpenChange = (next: boolean) => {
    setPreview(null);
    setProblem(null);
    onOpenChange(next);
  };

  const runTestFetch = async () => {
    const url = getValues("url").trim();
    setPreview(null);
    if (!url) {
      setProblem("Enter a feed address to test.");
      return;
    }
    setProblem(null);
    setTesting(true);
    try {
      const result = await unwrap(fetchFeedUrlAction(url));
      setPreview({
        url,
        title: result.source.title || "Untitled feed",
        itemCount: result.items.length,
        latest: result.items.slice(0, 3).map((item) => item.title),
      });
      // Save typing: take the feed's own title when no name was given.
      if (!getValues("name").trim() && result.source.title) {
        setValue("name", result.source.title.slice(0, 120), { shouldValidate: true });
      }
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add feed" : "Edit feed"}</DialogTitle>
          <DialogDescription>
            Paste a feed address and test it. The test fills in the name for you.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(async (values) => {
            setProblem(null);
            const failure = await onSave(values);
            if (failure) setProblem(failure);
            else setPreview(null);
          })}
          noValidate
          className="grid gap-4"
        >
          <FormSection title="Source">
          <div className="grid gap-2">
            <Label htmlFor="rss-feed-url">Feed URL</Label>
            <Input className="h-11 md:h-8"
              id="rss-feed-url"
              type="url"
              placeholder="https://news.ycombinator.com/rss"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={!!errors.url}
              aria-describedby={errors.url ? "rss-feed-url-hint rss-feed-url-error" : "rss-feed-url-hint"}
              disabled={busy}
              {...register("url")}
            />
            <p id="rss-feed-url-hint" className="text-xs text-muted-foreground">
              Paste the feed link. It usually ends in /rss, /feed or .xml.
            </p>
            {errors.url && <p role="alert" id="rss-feed-url-error" className="text-sm text-destructive">{errors.url.message}</p>}
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" className="h-11 max-sm:flex-1 sm:h-8" onClick={runTestFetch} disabled={testing || busy}>
                {testing ? <Loader2 className="animate-spin" /> : <PlugZap />}
                Test feed
              </Button>
            </div>
            {preview && preview.url === currentUrl?.trim() && (
              <div role="status" className="rounded-lg border bg-muted/40 p-3 text-sm">
                <p className="font-medium break-words">
                  Works: {preview.title} · {preview.itemCount} posts
                </p>
                {preview.latest.length > 0 && (
                  <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                    {preview.latest.map((title, index) => (
                      <li key={index} className="break-words">{title}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="rss-feed-name">Name</Label>
            <VoiceInput className="h-11 md:h-8"
              id="rss-feed-name"
              placeholder="e.g. Hacker News"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "rss-feed-name-error" : undefined}
              disabled={busy}
              {...register("name")}
            />
            {errors.name && <p role="alert" id="rss-feed-name-error" className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          </FormSection>

          <FormSection title="Settings">
          <div className="grid gap-2">
            <Label htmlFor="rss-feed-category">Category</Label>
            <VoiceInput className="h-11 md:h-8"
              id="rss-feed-category"
              placeholder="e.g. Tech"
              aria-invalid={!!errors.category}
              aria-describedby={errors.category ? "rss-feed-category-error" : undefined}
              disabled={busy}
              {...register("category")}
            />
            {errors.category && <p role="alert" id="rss-feed-category-error" className="text-sm text-destructive">{errors.category.message}</p>}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="rss-feed-interval">Refresh interval</Label>
            <Controller
              control={control}
              name="refreshIntervalMinutes"
              render={({ field }) => {
                // A feed saved with an interval that is not in the preset list still shows its value.
                const options: { value: number; label: string }[] = REFRESH_OPTIONS.some(
                  (option) => option.value === field.value
                )
                  ? [...REFRESH_OPTIONS]
                  : [...REFRESH_OPTIONS, { value: field.value, label: formatInterval(field.value) }].sort(
                      (a, b) => a.value - b.value
                    );
                return (
                  <Select
                    value={String(field.value)}
                    disabled={busy}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <SelectTrigger className="w-full h-11 md:h-8 data-[size=default]:h-11 md:data-[size=default]:h-8" id="rss-feed-interval">
                      <SelectValue placeholder="Select an interval" />
                    </SelectTrigger>
                    <SelectContent>
                      {options.map((option) => (
                        <SelectItem key={option.value} value={String(option.value)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                );
              }}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="rss-feed-enabled" className="font-medium">Enabled</Label>
              <p className="text-sm text-muted-foreground">Disabled feeds are hidden from the viewer.</p>
            </div>
            <Controller
              control={control}
              name="enabled"
              render={({ field }) => (
                <Switch
                  id="rss-feed-enabled"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={busy}
                  className="after:-inset-y-[13px] sm:after:-inset-y-2"
                />
              )}
            />
          </div>
          </FormSection>

          {problem && (
            <p role="alert" className="text-sm text-destructive">{problem}</p>
          )}

          {/* Short screens: the form scrolls, so keep its actions on screen. */}
          <DialogFooter className="max-sm:sticky max-sm:-bottom-4 max-sm:bg-muted max-lg:[@media(max-height:500px)]:sticky max-lg:[@media(max-height:500px)]:-bottom-4 max-lg:[@media(max-height:500px)]:bg-muted">
            <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={() => handleOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" className="h-11 sm:h-8" disabled={busy || testing}>
              {busy && <Loader2 className="animate-spin" />}
              {mode === "create" ? "Add feed" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
