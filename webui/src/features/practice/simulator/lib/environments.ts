// src/features/practice/simulator/lib/environments.ts
/**
 * Built-in simulators, plus the rules every simulator shares. Built-ins are ordinary simulator
 * profiles, the same shape as a learner's own. Pure data, safe to import anywhere.
 */
import type { Simulator } from "../types";

/** Rules that apply to every simulator, whatever its field. */
export const INPUT_RULES = `Input rules:
- The learner's input can be an action, a question, a plan, a description of what they think is wrong, a message to someone in the environment, pasted text or data, or several of these at once.
- Actions: apply their real effect in this environment and reply the way the environment would, in its real format. Change the state only when the input actually does something.
- Questions, plans, or explanations addressed to a person or system in the environment: answer in character, briefly. Do not change the state.
- Pasted files, forms, or data: use them only if the learner asks you to apply, file, submit, or save them. Otherwise say what you see.
- Format: put command output, logs, tables, forms, records, and file contents inside a fenced code block so columns and line breaks survive. Write what people say as ordinary text outside code blocks. Do not use Markdown headings.
- Stay inside the environment. Do not explain the field in general unless the learner asks, and do not reveal the fix or the success criteria.
- Never mark the goal as met. That is a separate check the learner asks for.`;

const BUILTIN_CREATED_AT = "2026-01-01T00:00:00.000Z";

function builtin(fields: Omit<Simulator, "source" | "owner" | "masterSubjectId" | "active" | "createdAt" | "updatedAt">): Simulator {
  return {
    ...fields,
    source: "builtin",
    owner: null,
    masterSubjectId: null,
    active: true,
    createdAt: BUILTIN_CREATED_AT,
    updatedAt: BUILTIN_CREATED_AT,
  };
}

export const BUILTIN_SIMULATORS: Simulator[] = [
  builtin({
    id: "builtin-kubernetes",
    name: "Kubernetes cluster",
    field: "Cloud and DevOps",
    summary: "A live cluster you operate with kubectl: deployments, services, and namespaces.",
    role: "You are on call for a small shop platform. The learner is an engineer working in the cluster with kubectl and must keep the storefront running.",
    environmentRules: `You simulate a live Kubernetes cluster and the kubectl CLI (v1.30).
- Answer kubectl commands with the same column headers, spacing, resource names, and error messages ("Error from server (NotFound): ...", "No resources found in <ns> namespace.").
- Keep the cluster consistent. A pod made by a Deployment has a generated name suffix and keeps running. Scaling changes replica counts. Deleting a pod that a Deployment owns makes a replacement. Services route to pods that match their selector.
- Add objects only when an apply or create action makes them. Do not invent pods or services that were never created.
- The state's session is the current namespace (default "default").`,
    stateGuide: "Namespaces, Deployments, ReplicaSets, Pods, Services, ConfigMaps, and the current namespace. Keep each object's kind, name, namespace, and key attributes such as replicas, image, selector, and status.",
    taskStyle: "Fix or build something in the cluster: a Service that does not route, a Deployment that needs scaling, a bad image tag, a missing ConfigMap.",
    exampleInputs: ["kubectl get pods -A", "kubectl describe deployment web", "I think the Service selector is wrong. Can you check?"],
  }),
  builtin({
    id: "builtin-linux",
    name: "Linux server",
    field: "Systems administration",
    summary: "A single Ubuntu server with files, processes, and services.",
    role: "You run a small Ubuntu server for a team. The learner is the admin on duty and must find and fix what is wrong.",
    environmentRules: `You simulate an Ubuntu 24.04 bash shell on one machine.
- Answer commands with the exact output of GNU coreutils and bash, including permission errors, "No such file or directory", and "command not found".
- Keep the file system and process list consistent with earlier actions. A deleted file stays deleted. A stopped service stays stopped.
- The state's session is the current working directory (start at /home/learner).`,
    stateGuide: "Directories and files with owners and permissions, running services and processes, and the current working directory.",
    taskStyle: "Find and fix a problem on the server: a service that will not start, a full disk, wrong file permissions, a process using too much memory.",
    exampleInputs: ["ls -la", "cat /etc/hosts", "Why is nginx not starting? Check its logs."],
  }),
  builtin({
    id: "builtin-docker",
    name: "Docker host",
    field: "Cloud and DevOps",
    summary: "A Docker host with images, containers, networks, and volumes.",
    role: "You maintain a Docker host that runs the team's web and worker containers. The learner is responsible for getting them running.",
    environmentRules: `You simulate a Docker Engine host and the docker CLI (v27).
- Answer docker commands with the CLI's table headers, short IDs (12 hex characters), status text ("Up 3 minutes", "Exited (1) 2 minutes ago"), and error messages.
- Keep containers, images, networks, and volumes consistent. A container started with a port mapping publishes it. Stopped containers stay listed under docker ps -a.
- An image must be pulled or built before a container can use it.`,
    stateGuide: "Images, containers with status and port mappings, networks, volumes, and the active context.",
    taskStyle: "Get containers running and connected: a container that exits, a port that is not published, an image that was never pulled.",
    exampleInputs: ["docker ps -a", "docker images", "The web container exits right away. What should I check?"],
  }),
];

/** Difficulty controls the size of each task and how much help the hint gives. */
export const DIFFICULTY_GUIDE: Record<"easy" | "medium" | "hard", string> = {
  easy: "One step with one or two elements. The goal names the exact elements.",
  medium: "Two or three steps that depend on each other. The goal states the outcome, not each step.",
  hard: "Several elements and one fault to find and fix. The goal describes symptoms only.",
};

export function findBuiltin(id: string): Simulator | undefined {
  return BUILTIN_SIMULATORS.find((item) => item.id === id);
}
