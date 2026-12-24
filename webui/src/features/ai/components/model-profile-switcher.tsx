"use client";

// src/features/ai/components/model-profile-switcher.tsx
/**
 * Navbar control that shows the model profile the current page will use and lets the user
 * change it. The choice is saved for this page only. The page path is also stored in a cookie
 * so server actions on this page use the same profile.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getPageModelState, selectPageModel } from "../actions/profiles";
import { AI_PAGE_COOKIE, AI_PROFILES_CHANGED_EVENT, type PageModelState } from "../types";

export function ModelProfileSwitcher() {
  const pathname = usePathname();
  const [state, setState] = useState<PageModelState | null>(null);
  const [pending, startTransition] = useTransition();

  const load = useCallback(async () => {
    const result = await getPageModelState(pathname);
    if (result.ok) setState(result.data);
  }, [pathname]);

  useEffect(() => {
    document.cookie = `${AI_PAGE_COOKIE}=${encodeURIComponent(pathname)}; path=/; max-age=31536000; samesite=lax`;
    let active = true;
    void getPageModelState(pathname).then((result) => {
      if (active && result.ok) setState(result.data);
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const onChange = () => void load();
    window.addEventListener(AI_PROFILES_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(AI_PROFILES_CHANGED_EVENT, onChange);
  }, [load]);

  if (!state) return null;

  if (state.profiles.length === 0) {
    return (
      <Link href="/settings/ai" className="inline-flex min-h-11 items-center whitespace-nowrap text-sm font-medium text-accent-foreground underline-offset-4 md:min-h-8 hover:underline">
        Add a model
      </Link>
    );
  }

  function choose(profileId: string) {
    startTransition(async () => {
      const result = await selectPageModel(pathname, profileId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("This page will use the selected model.");
      await load();
    });
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="hidden whitespace-nowrap text-xs text-muted-foreground min-[1700px]:inline">Model</span>
      <Select value={state.selectedId ?? undefined} onValueChange={choose} disabled={pending}>
        <SelectTrigger className="h-11 w-36 min-w-0 max-md:w-full md:h-8 md:max-lg:w-28 md:max-lg:pointer-coarse:data-[size=default]:h-11 2xl:w-40" aria-label="Model profile for this page">
          <SelectValue placeholder="Choose a model" />
        </SelectTrigger>
        <SelectContent align="end" className="max-lg:max-w-[calc(100vw-1rem)]">
          {state.profiles.map((profile) => (
            <SelectItem key={profile.id} value={profile.id} className="max-lg:min-h-11">
              {profile.name}
              {profile.isDefault ? " (default)" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
