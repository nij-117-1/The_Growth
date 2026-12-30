// Pure logic for the settings "setup" hints. No server imports, so it runs under node:test.

export interface ProfileRef {
  id: string;
  name: string;
}

export interface AiDefaults {
  light: string | null;
  complex: string | null;
}

export type AiSetupState = "no-profiles" | "no-complex-default" | "ready";

export interface AiSetup {
  state: AiSetupState;
  /** Name of the default complex profile, when there is one. */
  complexName: string | null;
  /** Name of the default light profile, when there is one. */
  lightName: string | null;
}

/**
 * The complex default is what a call uses when it does not say which tier it wants,
 * so without one the AI features have nothing to fall back on.
 */
export function aiSetup(profiles: ProfileRef[], defaults: AiDefaults): AiSetup {
  const nameOf = (id: string | null) => (id ? profiles.find((p) => p.id === id)?.name ?? null : null);
  const complexName = nameOf(defaults.complex);
  const lightName = nameOf(defaults.light);
  const state: AiSetupState = profiles.length === 0 ? "no-profiles" : complexName ? "ready" : "no-complex-default";
  return { state, complexName, lightName };
}

/** Short plain-language line for the AI page. Says what to do next, never blames the user. */
export function aiSetupMessage(setup: AiSetup): string {
  switch (setup.state) {
    case "no-profiles":
      return "No model yet. Add a profile with a model name and an API key to use AI features.";
    case "no-complex-default":
      return "Pick a default complex model, so AI features have one to use when a page does not choose.";
    case "ready": {
      const light = setup.lightName ? ` Default light model: ${setup.lightName}.` : " No default light model; complex is used for everything.";
      return `Default complex model: ${setup.complexName}.${light}`;
    }
  }
}

/** Whether the settings tabs should show a "needs setup" mark. */
export function aiNeedsSetup(setup: AiSetup): boolean {
  return setup.state !== "ready";
}

export function questLabel(system: boolean): "On" | "Off" {
  return system ? "On" : "Off";
}
