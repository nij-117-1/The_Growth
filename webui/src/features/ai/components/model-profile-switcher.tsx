"use client";

// src/features/ai/components/model-profile-switcher.tsx
/**
 * Navbar control for the light model and the complex model: one button that shows both, and a
 * menu with a separate section for each. It shows the model that the current page will use for
 * that tier, and lets the user change it.
 * A choice is saved for this page and tier only. The page path is also stored in a cookie so
 * server actions on this page use the same models.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useEffect, useState, useTransition } from "react";
import { ChevronDown, Brain, Zap } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { getPageModelState, selectPageModel } from "../actions/profiles";
import {
  AI_PAGE_COOKIE,
  AI_PROFILES_CHANGED_EVENT,
  MODEL_TIER_HINTS,
  MODEL_TIER_LABELS,
  MODEL_TIERS,
  type ModelTier,
  type PageModelState,
} from "../types";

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
      <Link href="/settings/ai" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-md border border-border px-3 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring md:min-h-9">
        Add a model
      </Link>
    );
  }

  function choose(tier: ModelTier, profileId: string) {
    startTransition(async () => {
      const result = await selectPageModel(pathname, tier, profileId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`This page will use the selected ${MODEL_TIER_LABELS[tier].toLowerCase()} model.`);
      await load();
    });
  }

  // Only a profile the list contains counts as chosen. Otherwise the button would name a model not in use.
  const tiers = MODEL_TIERS.map((tier) => {
    const profiles = state.profiles.filter((p) => p.tier === tier || p.tier === null);
    const selected = profiles.find((p) => p.id === state.selections[tier].selectedId) ?? null;
    return { tier, profiles, selected, label: MODEL_TIER_LABELS[tier], Icon: TIER_ICONS[tier] };
  });
  const summary = tiers.map((t) => `${t.label}: ${t.selected?.name ?? "not set"}`).join(", ");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex h-11 min-w-0 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 max-md:h-auto max-md:w-full max-md:py-2 md:h-9 md:max-lg:pointer-coarse:h-11"
        aria-label={`Models for this page. ${summary}`}
        title={summary}
        disabled={pending}
      >
        <span className="flex min-w-0 items-center gap-2 max-md:flex-1 max-md:flex-col max-md:items-start max-md:gap-1">
          {tiers.map(({ tier, selected, label, Icon }, i) => (
            <span key={tier} className={cn("flex min-w-0 max-w-full items-center gap-1.5", i > 0 && "md:border-l md:border-border md:pl-2")}>
              <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="max-w-24 truncate max-md:max-w-none md:max-lg:sr-only xl:max-2xl:max-w-20 2xl:max-w-36">{selected?.name ?? label}</span>
            </span>
          ))}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[70dvh] w-72 max-w-[calc(100vw-1rem)] overflow-y-auto">
        {tiers.map(({ tier, profiles, selected, label, Icon }, i) => (
          <Fragment key={tier}>
            {i > 0 && <DropdownMenuSeparator />}
            <DropdownMenuLabel className="whitespace-normal">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Icon className="size-4" aria-hidden="true" />
                {label} model
              </span>
              <span className="block text-xs font-normal leading-snug text-muted-foreground">{MODEL_TIER_HINTS[tier]}</span>
            </DropdownMenuLabel>
            {profiles.length === 0 ? (
              <DropdownMenuItem asChild>
                <Link href="/settings/ai" className="cursor-pointer max-lg:min-h-11">
                  Add a {label.toLowerCase()} model
                </Link>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuRadioGroup aria-label={`${label} model`} value={selected?.id ?? ""} onValueChange={(id) => choose(tier, id)}>
                {profiles.map((profile) => (
                  <DropdownMenuRadioItem key={profile.id} value={profile.id} className="cursor-pointer max-lg:min-h-11">
                    <span className="truncate">
                      {profile.name}
                      {profile.isDefault ? " (default)" : ""}
                    </span>
                    {profile.tier === null && <span className="text-xs text-muted-foreground">either tier</span>}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            )}
          </Fragment>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings/ai" className="cursor-pointer max-lg:min-h-11">
            Manage models
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const TIER_ICONS = { light: Zap, complex: Brain } satisfies Record<ModelTier, typeof Zap>;
