// src/features/practice/simulator/lib/environments.ts
/**
 * Environment profiles for the Virtual Simulator. Each profile tells the model how the real tool
 * behaves, so the simulated output looks like that tool. Pure data, safe to import anywhere.
 */
import type { SimulatorEnvironment } from "../types";

export interface EnvironmentProfile {
  label: string;
  /** Shown in the terminal header, e.g. "kubectl". */
  prompt: string;
  /** Example commands shown in the empty terminal. */
  examples: string[];
  /** Behaviour rules for the model. The learner's command is sent separately as data. */
  instructions: string;
}

const KUBERNETES: EnvironmentProfile = {
  label: "Kubernetes cluster",
  prompt: "kubectl",
  examples: ["kubectl get pods -A", "kubectl create namespace shop", "kubectl describe deployment web"],
  instructions: `You simulate a live Kubernetes cluster and the kubectl CLI.
- Answer each command the way kubectl (v1.30) does: the same column headers, spacing, resource names, error messages ("Error from server (NotFound): ...", "No resources found in <ns> namespace."), and exit codes (0 success, 1 error).
- Keep the cluster state consistent. A pod created by a Deployment has a generated name suffix and keeps running. Scaling changes replica counts. Deleting a pod that a Deployment owns makes a replacement. Services point at pods by label.
- Use the state as the only source of truth. Add objects only when a command creates them. Do not invent pods or services that were never created.
- Support the usual verbs: get, describe, create, apply (simple YAML), delete, scale, expose, logs, edit-free patches, config current-context, and namespaces. Any other command gets a realistic kubectl error.
- The state's "session" field is the current namespace (default "default"). Change it only with "kubectl config set-context --current --namespace=...".
- Logs are short and plausible for the app named in the task.`,
};

const LINUX: EnvironmentProfile = {
  label: "Linux shell",
  prompt: "bash",
  examples: ["ls -la", "cat /etc/hosts", "ps aux | grep nginx"],
  instructions: `You simulate a Linux (Ubuntu 24.04) bash shell on a single machine.
- Answer each command the way GNU coreutils and bash do: exact output format, permission errors, "No such file or directory", and exit codes.
- Keep the file system and process list consistent with earlier commands. A file that was deleted stays deleted. A service that was stopped stops.
- The state's "session" field is the current working directory (start at /home/learner).
- Support pipes, redirection, and common tools (ls, cd, cat, grep, find, chmod, chown, ps, kill, systemctl, tail, head, wc, echo, mkdir, touch, cp, mv, rm, df, du). Anything else gets "command not found" with exit code 127.
- Do not run anything destructive outside the simulated state.`,
};

const DOCKER: EnvironmentProfile = {
  label: "Docker host",
  prompt: "docker",
  examples: ["docker ps -a", "docker images", "docker run -d -p 8080:80 nginx"],
  instructions: `You simulate a Docker Engine host and the docker CLI (v27).
- Answer each command the way the docker CLI does: table headers, short IDs (12 hex characters), status text ("Up 3 minutes", "Exited (1) 2 minutes ago"), and error messages with exit codes.
- Keep containers, images, networks, and volumes consistent. A container started with a port mapping publishes it. Stopped containers stay listed with docker ps -a.
- Use the state as the only source of truth. An image must be pulled or built before a container can use it.
- The state's "session" field is the active docker context (default "default").`,
};

const CUSTOM: EnvironmentProfile = {
  label: "Custom tool",
  prompt: "$",
  examples: [],
  instructions: `You simulate the command-line tool named in the "Tool" section of the request. Learn how that tool really behaves and answer with its real output format, errors, and exit codes. If the tool name is unknown or not a command-line tool, say so in stderr with exit code 127 and keep the state unchanged.
- Keep the state consistent with earlier commands.
- The state's "session" field holds the tool's current context, such as a project, database, or working directory.`,
};

export const ENVIRONMENTS: Record<SimulatorEnvironment, EnvironmentProfile> = {
  kubernetes: KUBERNETES,
  linux: LINUX,
  docker: DOCKER,
  custom: CUSTOM,
};

/** Difficulty controls the size of each task and how much help the hint gives. */
export const DIFFICULTY_GUIDE: Record<"easy" | "medium" | "hard", string> = {
  easy: "One step with one or two resources. The goal names the exact resources.",
  medium: "Two or three steps that depend on each other. The goal states the outcome, not each command.",
  hard: "Several resources and one fault to find and fix, such as a bad selector, a wrong image, or a missing config. The goal describes symptoms only.",
};
