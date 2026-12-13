// src/features/ai/actions/profiles.ts
"use server";

/**
 * Server actions for a user's model profiles and the per-page choice shown in the navbar.
 * API keys are accepted here, encrypted, and never returned. Clients only get AiProfileView
 * and PageModelState objects.
 */
import { revalidatePath } from "next/cache";
import { getCurrentIdentity, normalizePagePath, resolveProfile, SHARED_PROFILE_ID, SHARED_PROFILE_NAME } from "../lib/llm";
import {
  buildStoredConfig,
  getSharedConfig,
  getUserState,
  newProfileId,
  updateUserState,
  type StoredProfile,
  type UserAiState,
} from "../lib/store";
import type { AiProfileInput, AiProfileOption, AiProfileView, PageModelState } from "../types";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

const MAX_PROFILES = 20;
const MAX_NAME_LENGTH = 80;

function toView(profile: StoredProfile, defaultId: string | null): AiProfileView {
  return {
    id: profile.id,
    name: profile.name,
    modelName: profile.modelName,
    baseUrl: profile.baseUrl,
    hasApiKey: Boolean(profile.apiKeyEncrypted),
    isDefault: profile.id === defaultId,
    updatedAt: profile.updatedAt,
  };
}

function validate(input: AiProfileInput): string | null {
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

/** The user's profiles, with the default marked. Keys are never included. */
export async function listAiProfiles(): Promise<
  ActionResult<{ profiles: AiProfileView[]; defaultId: string | null; sharedConfigured: boolean }>
> {
  try {
    const identity = await getCurrentIdentity();
    const state = await getUserState(identity.username);
    const shared = await getSharedConfig();
    const defaultId = state.profiles.some((p) => p.id === state.defaultProfileId) ? state.defaultProfileId : state.profiles[0]?.id ?? null;
    return {
      ok: true,
      data: {
        profiles: state.profiles.map((p) => toView(p, defaultId)),
        defaultId,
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
    const stored: StoredProfile =
      existing && !newKey
        ? { ...existing, name, modelName: input.modelName.trim(), baseUrl: input.baseUrl.trim(), updatedAt: now }
        : {
            id: existing?.id ?? newProfileId(),
            name,
            createdAt: existing?.createdAt ?? now,
            ...buildStoredConfig({
              modelName: input.modelName.trim(),
              baseUrl: input.baseUrl.trim(),
              apiKey: newKey,
            }),
          };

    await updateUserState(identity.username, (s) => {
      if (existing) {
        s.profiles = s.profiles.map((p) => (p.id === stored.id ? stored : p));
      } else {
        s.profiles.push(stored);
      }
      if (!s.profiles.some((p) => p.id === s.defaultProfileId)) s.defaultProfileId = s.profiles[0]?.id ?? null;
    });

    revalidatePath("/settings/ai");
    const defaultId = (await getUserState(identity.username)).defaultProfileId;
    return { ok: true, data: toView(stored, defaultId) };
  } catch (error) {
    return failure(error, "Could not save the model profile.");
  }
}

/** Removes a profile and any page choices that pointed to it. Another profile becomes default if needed. */
export async function deleteAiProfile(id: string): Promise<ActionResult> {
  try {
    const identity = await getCurrentIdentity();
    await updateUserState(identity.username, (s) => {
      s.profiles = s.profiles.filter((p) => p.id !== id);
      for (const [page, profileId] of Object.entries(s.pageSelections)) {
        if (profileId === id) delete s.pageSelections[page];
      }
      if (s.defaultProfileId === id || !s.profiles.some((p) => p.id === s.defaultProfileId)) {
        s.defaultProfileId = s.profiles[0]?.id ?? null;
      }
    });
    revalidatePath("/settings/ai");
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error, "Could not delete the model profile.");
  }
}

/** Makes a profile the default for pages that have no choice of their own. */
export async function setDefaultAiProfile(id: string): Promise<ActionResult> {
  try {
    const identity = await getCurrentIdentity();
    const state = await getUserState(identity.username);
    if (!state.profiles.some((p) => p.id === id)) return { ok: false, error: "That profile no longer exists." };
    await updateUserState(identity.username, (s) => {
      s.defaultProfileId = id;
    });
    revalidatePath("/settings/ai");
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error, "Could not set the default profile.");
  }
}

function optionsFor(state: UserAiState, shared: boolean): AiProfileOption[] {
  const defaultId = state.profiles.some((p) => p.id === state.defaultProfileId) ? state.defaultProfileId : state.profiles[0]?.id;
  const own: AiProfileOption[] = state.profiles.map((p) => ({
    id: p.id,
    name: p.name,
    modelName: p.modelName,
    kind: "own",
    isDefault: p.id === defaultId,
  }));
  if (shared) {
    return [
      ...own,
      {
        id: SHARED_PROFILE_ID,
        name: SHARED_PROFILE_NAME,
        modelName: "",
        kind: "shared",
        isDefault: own.length === 0,
      },
    ];
  }
  return own;
}

/** The profiles and the one in use for a page, for the navbar switcher. */
export async function getPageModelState(pathname: string): Promise<ActionResult<PageModelState>> {
  try {
    const identity = await getCurrentIdentity();
    const page = normalizePagePath(pathname);
    if (!page) return { ok: false, error: "Unknown page." };

    const state = await getUserState(identity.username);
    const shared = await getSharedConfig();
    const profile = await resolveProfile(identity.username, page);

    return {
      ok: true,
      data: {
        pagePath: page,
        profiles: optionsFor(state, Boolean(shared)),
        selectedId: profile?.id ?? null,
        selectedFromPage: Boolean(profile && state.pageSelections[page] === profile.id),
      },
    };
  } catch (error) {
    return failure(error, "Could not load the model for this page.");
  }
}

/** Remembers the profile the user picked for one page. The choice is used on that page from now on. */
export async function selectPageModel(pathname: string, profileId: string): Promise<ActionResult<{ selectedId: string }>> {
  try {
    const identity = await getCurrentIdentity();
    const page = normalizePagePath(pathname);
    if (!page) return { ok: false, error: "Unknown page." };

    const state = await getUserState(identity.username);
    const shared = await getSharedConfig();
    const valid =
      profileId === SHARED_PROFILE_ID ? Boolean(shared) : state.profiles.some((p) => p.id === profileId);
    if (!valid) return { ok: false, error: "That model profile no longer exists." };

    await updateUserState(identity.username, (s) => {
      s.pageSelections[page] = profileId;
    });
    return { ok: true, data: { selectedId: profileId } };
  } catch (error) {
    return failure(error, "Could not change the model for this page.");
  }
}
