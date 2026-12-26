// src/features/ai/actions/profiles.ts
"use server";

/**
 * Server actions for a user's model profiles, their light and complex defaults, and the per-page
 * choice for each tier shown in the navbar. API keys are accepted here, encrypted, and never
 * returned. Clients only get AiProfileView and PageModelState objects.
 */
import { revalidatePath } from "next/cache";
import { getCurrentIdentity, normalizePagePath, resolveProfile, SHARED_PROFILE_ID, SHARED_PROFILE_NAME } from "../lib/llm";
import {
  buildStoredConfig,
  getSharedConfig,
  getUserState,
  newProfileId,
  tierOf,
  updateUserState,
  type StoredProfile,
  type UserAiState,
} from "../lib/store";
import {
  MODEL_TIERS,
  type AiProfileInput,
  type AiProfileOption,
  type AiProfileView,
  type ModelTier,
  type PageModelState,
  type TierDefaults,
  type TierSelection,
} from "../types";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

const MAX_PROFILES = 20;
const MAX_NAME_LENGTH = 80;

function isTier(value: unknown): value is ModelTier {
  return typeof value === "string" && (MODEL_TIERS as readonly string[]).includes(value);
}

function toView(profile: StoredProfile, defaults: TierDefaults): AiProfileView {
  return {
    id: profile.id,
    name: profile.name,
    modelName: profile.modelName,
    customEndpoint: Boolean(profile.baseUrl),
    hasApiKey: Boolean(profile.apiKeyEncrypted),
    tier: tierOf(profile),
    isDefault: defaults[tierOf(profile)] === profile.id,
    updatedAt: profile.updatedAt,
  };
}

function validate(input: AiProfileInput): string | null {
  if (!isTier(input.tier)) return "Choose whether this is a light or a complex model.";
  if (!input.modelName?.trim()) return "Model name is required.";
  if (input.name && input.name.trim().length > MAX_NAME_LENGTH) return `Name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  if (input.baseUrl && !/^https?:\/\//i.test(input.baseUrl.trim())) {
    return "Base URL must start with http:// or https://.";
  }
  return null;
}

function failure(error: unknown, fallback: string): { ok: false; error: string } {
  return { ok: false, error: error instanceof Error ? error.message : fallback };
}

/** The user's profiles, with the default for each tier marked. Keys are never included. */
export async function listAiProfiles(): Promise<
  ActionResult<{ profiles: AiProfileView[]; defaults: TierDefaults; sharedConfigured: boolean }>
> {
  try {
    const identity = await getCurrentIdentity();
    const state = await getUserState(identity.username);
    const shared = await getSharedConfig();
    return {
      ok: true,
      data: {
        profiles: state.profiles.map((p) => toView(p, state.defaults)),
        defaults: state.defaults,
        sharedConfigured: Boolean(shared),
      },
    };
  } catch (error) {
    return failure(error, "Could not load model profiles.");
  }
}

/** Creates a profile, or updates one. On update an empty apiKey keeps the stored key. */
export async function saveAiProfile(input: AiProfileInput): Promise<ActionResult<AiProfileView>> {
  try {
    const identity = await getCurrentIdentity();
    const error = validate(input);
    if (error) return { ok: false, error };

    const state = await getUserState(identity.username);
    const existing = input.id ? state.profiles.find((p) => p.id === input.id) : undefined;
    if (input.id && !existing) return { ok: false, error: "That profile no longer exists." };
    if (!existing && state.profiles.length >= MAX_PROFILES) {
      return { ok: false, error: `You can keep up to ${MAX_PROFILES} profiles.` };
    }
    const newKey = input.apiKey?.trim() ?? "";
    if (!existing && !newKey) return { ok: false, error: "API key is required." };

    const name = input.name.trim() || input.modelName.trim();
    const now = new Date().toISOString();
    // An omitted base URL keeps the saved one, so the browser never has to send it back.
    const baseUrl = input.baseUrl === undefined ? existing?.baseUrl ?? "" : input.baseUrl.trim();
    const stored: StoredProfile =
      existing && !newKey
        ? {
            ...existing,
            name,
            tier: input.tier,
            modelName: input.modelName.trim(),
            baseUrl,
            updatedAt: now,
          }
        : {
            id: existing?.id ?? newProfileId(),
            name,
            tier: input.tier,
            createdAt: existing?.createdAt ?? now,
            ...buildStoredConfig({
              modelName: input.modelName.trim(),
              baseUrl,
              apiKey: newKey,
            }),
          };

    await updateUserState(identity.username, (s) => {
      if (existing) {
        s.profiles = s.profiles.map((p) => (p.id === stored.id ? stored : p));
      } else {
        s.profiles.push(stored);
      }
    });

    revalidatePath("/settings/ai");
    const saved = await getUserState(identity.username);
    return { ok: true, data: toView(stored, saved.defaults) };
  } catch (error) {
    return failure(error, "Could not save the model profile.");
  }
}

/** Removes a profile and any page choices that pointed to it. Each tier gets a new default if needed. */
export async function deleteAiProfile(id: string): Promise<ActionResult> {
  try {
    const identity = await getCurrentIdentity();
    await updateUserState(identity.username, (s) => {
      s.profiles = s.profiles.filter((p) => p.id !== id);
      for (const selection of Object.values(s.pageSelections)) {
        for (const tier of MODEL_TIERS) {
          if (selection[tier] === id) delete selection[tier];
        }
      }
    });
    revalidatePath("/settings/ai");
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error, "Could not delete the model profile.");
  }
}

/** Makes a profile the default for its own tier (light or complex). Pages without a choice use it. */
export async function setDefaultAiProfile(id: string): Promise<ActionResult<ModelTier>> {
  try {
    const identity = await getCurrentIdentity();
    const state = await getUserState(identity.username);
    const profile = state.profiles.find((p) => p.id === id);
    if (!profile) return { ok: false, error: "That profile no longer exists." };
    const tier = tierOf(profile);
    await updateUserState(identity.username, (s) => {
      s.defaults[tier] = id;
    });
    revalidatePath("/settings/ai");
    return { ok: true, data: tier };
  } catch (error) {
    return failure(error, "Could not set the default profile.");
  }
}

function optionsFor(state: UserAiState, shared: boolean): AiProfileOption[] {
  const own: AiProfileOption[] = state.profiles.map((p) => ({
    id: p.id,
    name: p.name,
    modelName: p.modelName,
    kind: "own",
    tier: tierOf(p),
    isDefault: state.defaults[tierOf(p)] === p.id,
  }));
  if (shared) {
    return [
      ...own,
      {
        id: SHARED_PROFILE_ID,
        name: SHARED_PROFILE_NAME,
        modelName: "",
        kind: "shared",
        // The shared key can serve either tier.
        tier: null,
        isDefault: own.length === 0,
      },
    ];
  }
  return own;
}

/** The profiles, and the one in use for each tier on a page, for the navbar switchers. */
export async function getPageModelState(pathname: string): Promise<ActionResult<PageModelState>> {
  try {
    const identity = await getCurrentIdentity();
    const page = normalizePagePath(pathname);
    if (!page) return { ok: false, error: "Unknown page." };

    const state = await getUserState(identity.username);
    const shared = await getSharedConfig();

    const selections = {} as Record<ModelTier, TierSelection>;
    for (const tier of MODEL_TIERS) {
      const profile = await resolveProfile(identity.username, page, tier);
      selections[tier] = {
        selectedId: profile?.id ?? null,
        selectedFromPage: Boolean(profile && state.pageSelections[page]?.[tier] === profile.id),
      };
    }

    return {
      ok: true,
      data: {
        pagePath: page,
        profiles: optionsFor(state, Boolean(shared)),
        selections,
      },
    };
  } catch (error) {
    return failure(error, "Could not load the models for this page.");
  }
}

/**
 * Remembers the light or complex model the user picked for one page. The choice applies to that
 * tier on that page from now on.
 */
export async function selectPageModel(
  pathname: string,
  tier: ModelTier,
  profileId: string,
): Promise<ActionResult<{ selectedId: string }>> {
  try {
    const identity = await getCurrentIdentity();
    const page = normalizePagePath(pathname);
    if (!page) return { ok: false, error: "Unknown page." };
    if (!isTier(tier)) return { ok: false, error: "Unknown model type." };

    const state = await getUserState(identity.username);
    const shared = await getSharedConfig();
    if (profileId === SHARED_PROFILE_ID) {
      if (!shared) return { ok: false, error: "That model profile no longer exists." };
    } else {
      const profile = state.profiles.find((p) => p.id === profileId);
      if (!profile) return { ok: false, error: "That model profile no longer exists." };
      if (tierOf(profile) !== tier) return { ok: false, error: `That model is not a ${tier} model.` };
    }

    await updateUserState(identity.username, (s) => {
      s.pageSelections[page] = { ...(s.pageSelections[page] ?? {}), [tier]: profileId };
    });
    return { ok: true, data: { selectedId: profileId } };
  } catch (error) {
    return failure(error, "Could not change the model for this page.");
  }
}
