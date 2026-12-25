"use client";

// src/features/ai/components/model-profile-switcher.tsx
/**
 * Navbar control with two pickers, one for the light model and one for the complex model. Each
 * shows the model that the current page will use for that tier, and lets the user change it.
 * A choice is saved for this page and tier only. The page path is also stored in a cookie so
 * server actions on this page use the same models.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getPageModelState, selectPageModel } from "../actions/profiles";
import {
  AI_PAGE_COOKIE,
  AI_PROFILES_CHANGED_EVENT,
  MODEL_TIER_HINTS,
  MODEL_TIER_LABELS,
  MODEL_TIERS,
  type AiProfileOption,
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
      <Link href="/settings/ai" className="inline-flex min-h-11 items-center whitespace-nowrap text-sm font-medium text-accent-foreground underline-offset-4 md:min-h-8 hover:underline">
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

  return (
    <div className="flex min-w-0 items-center gap-2">
      {MODEL_TIERS.map((tier) => (
        <TierPicker
          key={tier}
          tier={tier}
          profiles={state.profiles.filter((p) => p.tier === tier || p.tier === null)}
          selectedId={state.selections[tier].selectedId}
          disabled={pending}
          onChoose={(id) => choose(tier, id)}
        />
      ))}
    </div>
  );
}

interface TierPickerProps {
  tier: ModelTier;
  profiles: AiProfileOption[];
  selectedId: string | null;
  disabled: boolean;
  onChoose: (profileId: string) => void;
}

function TierPicker({ tier, profiles, selectedId, disabled, onChoose }: TierPickerProps) {
  const label = MODEL_TIER_LABELS[tier];

  if (profiles.length === 0) {
    return (
      <Link href="/settings/ai" className="inline-flex min-h-11 items-center whitespace-nowrap text-xs font-medium text-accent-foreground underline-offset-4 md:min-h-8 hover:underline">
        Add a {label.toLowerCase()} model
      </Link>
    );
  }

  // Only show a value the list contains. Otherwise the picker would look empty for a model in use.
  const value = profiles.some((p) => p.id === selectedId) ? (selectedId ?? undefined) : undefined;

  // Profiles marked for one tier are listed under that tier's heading, with its hint. Profiles
  // with no tier (shared keys that can serve either tier) get their own group.
  const tierProfiles = profiles.filter((p) => p.tier === tier);
  const anyTierProfiles = profiles.filter((p) => p.tier === null);
  const hint = MODEL_TIER_HINTS[tier];

  return (
    <div className="flex min-w-0 items-center gap-1">
      <span className="hidden whitespace-nowrap text-xs text-muted-foreground max-md:inline min-[1700px]:inline">{label}</span>
      <Select value={value} onValueChange={onChoose} disabled={disabled}>
        <SelectTrigger
          className="h-11 w-32 min-w-0 max-md:w-full md:h-8 md:max-lg:w-24 md:max-lg:pointer-coarse:data-[size=default]:h-11 2xl:w-40"
          aria-label={`${label} model for this page. ${hint}`}
          title={`${label} model: ${hint}`}
        >
          <SelectValue placeholder="Not set" />
        </SelectTrigger>
        <SelectContent align="end" className="max-lg:max-w-[calc(100vw-1rem)]">
          {tierProfiles.length > 0 && (
            <SelectGroup>
              <SelectLabel className="whitespace-normal text-xs leading-snug">
                <span className="font-semibold text-foreground">{label} model</span>
                <span className="block text-muted-foreground">{hint}</span>
              </SelectLabel>
              {tierProfiles.map((profile) => (
                <SelectItem key={profile.id} value={profile.id} className="max-lg:min-h-11">
                  {profile.name}
                  {profile.isDefault ? " (default)" : ""}
                </SelectItem>
              ))}
            </SelectGroup>
          )}
          {anyTierProfiles.length > 0 && (
            <SelectGroup>
              <SelectLabel className="whitespace-normal text-xs leading-snug">
                <span className="font-semibold text-foreground">Either tier</span>
                <span className="block text-muted-foreground">Shared models that can serve light or complex tasks.</span>
              </SelectLabel>
              {anyTierProfiles.map((profile) => (
                <SelectItem key={profile.id} value={profile.id} className="max-lg:min-h-11">
                  {profile.name}
                  {profile.isDefault ? " (default)" : ""}
                </SelectItem>
              ))}
            </SelectGroup>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}
