// src/features/utilities/rss/components/manager/RssManagerPage.tsx
/**
 * RSS Feed Manager page. Lists every configured feed provider with fetch,
 * enable/disable, edit, and delete actions, plus an add dialog. Loads the
 * feed list via useRssFeeds and shows skeletons while reading the server
 * JSON store.
 */
"use client";

import { useState } from "react";
import { Plus, Rss } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { RssTabs } from "../RssTabs";
import { FeedCard } from "./FeedCard";
import { FeedFormDialog } from "./FeedFormDialog";
import { useRssFeeds } from "../../hooks/useRssFeeds";
import type { RssFeedConfig, RssFeedInput } from "../../types";

const EXAMPLE_FEEDS = [
  { label: "Hacker News", url: "https://hnrss.org/frontpage" },
  { label: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { label: "NASA", url: "https://www.nasa.gov/feed/" },
];

function FeedSkeletons() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <p role="status" className="sr-only">
        Loading feeds…
      </p>
      {Array.from({ length: 3 }).map((_, index) => (
        <Card key={index}>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
            <div className="flex items-center justify-between pt-2">
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-7 w-20" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function RssManagerPage() {
  const { feeds, loading, error, busyId, createFeed, updateFeed, deleteFeed } = useRssFeeds();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [editingFeed, setEditingFeed] = useState<RssFeedConfig | undefined>(undefined);

  const [initialUrl, setInitialUrl] = useState("");

  const openCreate = (url = "") => {
    setInitialUrl(url);
    setMode("create");
    setEditingFeed(undefined);
    setDialogOpen(true);
  };

  const openEdit = (feed: RssFeedConfig) => {
    setMode("edit");
    setEditingFeed(feed);
    setDialogOpen(true);
  };

  const handleSave = async (input: RssFeedInput) => {
    const failure =
      mode === "edit" && editingFeed ? await updateFeed(editingFeed.id, input) : await createFeed(input);
    if (!failure) setDialogOpen(false);
    return failure;
  };

  const handleToggleEnabled = (id: string, enabled: boolean) => {
    void updateFeed(id, { enabled });
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* Phones: tabs and Add share one row; the navbar already names the page. */}
      <div className="max-sm:flex max-sm:items-center max-sm:gap-2 sm:space-y-6">
      <RssTabs />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-sm:sr-only">
          <h1 className="text-2xl font-bold tracking-tight">RSS Manager</h1>
          <p className="text-sm text-muted-foreground">
            Choose the blogs and news sites you follow. Their new posts show up in the Viewer.
          </p>
        </div>
        <Button onClick={() => openCreate()} className="h-11 max-sm:size-11 sm:h-8">
          <Plus />
          <span className="max-sm:sr-only">Add feed</span>
        </Button>
      </div>
      </div>

      {loading ? (
        <FeedSkeletons />
      ) : error && !feeds ? (
        <Card role="alert" className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 text-sm text-destructive">
            Could not load your feeds: {error}. Refresh the page to try again.
          </CardContent>
        </Card>
      ) : !feeds || feeds.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center max-sm:py-8">
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Rss className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-semibold">No feeds configured yet</h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Most blogs and news sites publish a feed. Try one of these, or add your own.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {EXAMPLE_FEEDS.map((example) => (
                <Button key={example.url} onClick={() => openCreate(example.url)} variant="outline" className="h-11 sm:h-8">
                  <Plus />
                  {example.label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {feeds.map((feed) => (
            <FeedCard
              key={feed.id}
              feed={feed}
              busy={busyId === feed.id}
              onEdit={openEdit}
              onDelete={(id) => void deleteFeed(id)}
              onToggleEnabled={handleToggleEnabled}
            />
          ))}
        </div>
      )}

      <FeedFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={mode}
        feed={editingFeed}
        initialUrl={initialUrl}
        busy={busyId === editingFeed?.id || busyId === "new"}
        onSave={handleSave}
      />
    </div>
  );
}
