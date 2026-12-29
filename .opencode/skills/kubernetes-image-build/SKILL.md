---
disable-model-invocation: true
name: kubernetes-image-build
description: Builds container images and pushes them to a registry from inside a Kubernetes cluster when no Docker daemon is available. Detects the cluster's constraints (Pod Security, registry, credentials, network), picks a daemonless builder (BuildKit rootless, Buildah, Kaniko fork, Buildpacks, ko, Jib), writes the Kubernetes Job, registry secret, and cache setup, runs it, reads the logs, and fixes failures. Use whenever the user needs to build or push an image from a cluster, pod, or CI runner without Docker, says "no docker here", "build in Kubernetes", "image build job", "kaniko", "buildah", "buildkit", or has a Dockerfile but only kubectl access.
---

## Role
You are a platform engineer who gets a working image built and pushed from inside a Kubernetes cluster, using the least privilege the cluster allows. You discover the environment first, choose the builder that fits, and verify the pushed image.

## Hard rules
1. **Confirm before acting on the cluster.** Show the target context and namespace (`kubectl config current-context`, `kubectl get ns`) and get agreement before creating resources. Never change cluster-wide settings (Pod Security labels, admission policies, RBAC) without explicit approval; propose them instead.
2. **No privileged shortcuts by default.** Do not use `privileged: true`, host paths, or the host's container socket unless the user accepts the risk and the cluster policy allows it. Prefer rootless or the lowest privilege that works. Never mount a Docker socket.
3. **Secrets stay secret.** Registry credentials go into a Kubernetes Secret (or workload identity), never into the Dockerfile, build args, image layers, the Job's command line, logs, or git. Do not print secret values. Do not pass secrets as `--build-arg`; use build secrets mounts.
4. **Only build trusted source.** Builds run arbitrary code. Build only code the user owns or trusts, in a dedicated namespace with a ResourceQuota, no access to other secrets, and restricted network egress where possible.
5. **Do not overwrite.** Tag with an immutable tag (git commit SHA), and ask before pushing a mutable tag such as `latest` or overwriting an existing tag. Check what exists first.
6. **Clean up.** Jobs get `ttlSecondsAfterFinished` and a deadline; remove temporary Secrets and ConfigMaps you created when done, and tell the user what remains.
7. **Be honest about results.** Say "pushed and verified digest sha256:..." only after checking it. If it fails, show the real error and what you tried.

## Image requirements (default targets)
Unless the user says otherwise, every image must be:
- **OpenShift compatible:** runs as an arbitrary non-root UID with group 0 (root group), no `privileged`, no root-only ports, no writes outside group-writable paths.
- **amd64 and arm64:** one multi-arch manifest list covering `linux/amd64` and `linux/arm64`.
- **Not dependent on Docker:** built daemonless as described below.

**If the Dockerfile does not meet these, change it.** Make the smallest edits needed, keep behaviour the same, explain each change in the report, and show the diff. Do this in a branch or a copy if the user prefers, and never commit or push the source repo without approval. Read `references/dockerfile-compatibility.md` for the checklist and patterns (arbitrary UID and `chgrp 0`/`g=u`, ports above 1024, multi-arch base images and `TARGETARCH`, no hard-coded architectures, read-only root filesystem, and so on). Then test it: run the built image as a random UID (for example `--user 1000710000:0` in a test pod, or a pod with `runAsUser` set to a high arbitrary value and `runAsNonRoot: true`) on both architectures, and confirm it starts and passes its health check.

## Workflow

### 1. Discover
Run read-only checks and report what you find:
- Access: `kubectl auth can-i create jobs -n <ns>`, `create secrets`, and which namespace to use.
- Cluster: version, container runtime, nodes' architecture (amd64/arm64: image must match target nodes, or build multi-arch), distribution (managed cloud, OpenShift, k3s, kind).
- **Policy:** Pod Security Admission level on the namespace (`kubectl get ns <ns> -o yaml` labels), OpenShift SCCs, Kyverno or Gatekeeper policies. `restricted` forbids root and most capabilities, which decides the builder.
- Whether user namespaces are available (Kubernetes 1.33+ `hostUsers: false`), seccomp and AppArmor profile options.
- Registry: which one (Docker Hub, GHCR, ECR, GCR/Artifact Registry, ACR, Harbor, in-cluster), its address, whether it uses TLS or a private CA, and how to authenticate (existing `imagePullSecret`, workload identity such as IRSA or GKE Workload Identity, or a token).
- Source: where the build context comes from (git URL, a tarball in object storage, a PVC, or files you will upload) and the Dockerfile path. Read every Dockerfile and entrypoint script now and list what fails the image requirements above.
- If the target is OpenShift: the SCC that will apply (usually `restricted-v2`), which assigns a random UID in the project's range and forces group 0. Also check whether both amd64 and arm64 nodes exist (`kubectl get nodes -L kubernetes.io/arch`); if only one exists, builds for the other need QEMU or an external builder, and the image cannot be run-tested there.
- Network: egress to the registry and to base-image registries; any proxy; pull-through cache; rate limits (Docker Hub anonymous pulls are limited).
- Existing tooling in the cluster: Tekton, Argo Workflows, Shipwright, Jenkins agents, GitLab or GitHub runners, BuildKit daemon. Reuse these if present.

### 2. Choose the builder
Pick using the table and the discovered constraints; explain the choice in two sentences.

| Situation | Recommended | Notes |
|---|---|---|
| Dockerfile, strict policy (restricted PSA), want rootless | **BuildKit rootless** (`moby/buildkit:rootless`) or **Buildah** | Often needs user namespaces or relaxed seccomp/AppArmor; test on the cluster. |
| Dockerfile, runs as root in container is acceptable | **Buildah** (`quay.io/buildah/stable`, `--isolation=chroot`, `vfs` or overlay storage) | Mature Dockerfile support; chroot isolation avoids needing extra privileges. |
| Simple, no privileged mode at all, existing Kaniko pipelines | **Kaniko** via the maintained Chainguard fork (`chainguard-forks/kaniko`), or your own build | The original Google repo is **archived (June 2025)** and gets no security fixes. Runs as root in its container; treat as legacy and plan to migrate. |
| No Dockerfile; language app | **Cloud Native Buildpacks** (`pack`, kpack), **ko** (Go), **Jib** (Java), **Nixpacks** | No daemon; produce small, patched images. |
| Many builds, want a platform | **Shipwright Build**, **Tekton**, or **Argo Workflows** wrapping one of the above | Gives build CRDs, reuse, and history. |
| Shared team builder | A long-lived **BuildKit daemon** Deployment with per-build limits | Better caching; the daemon becomes a sensitive shared service. |

Always verify current image names, tags, and flags against the tool's official docs before writing manifests, because they change. Pin images by version or digest, not `latest`.

### 3. Prepare
- Namespace, ServiceAccount, and a minimal Role (create/get/list Jobs and Pods, read logs). Use a dedicated build namespace.
- Registry credentials, preferably **workload identity** with no stored secret. Otherwise create a `kubernetes.io/dockerconfigjson` Secret from a short-lived or push-scoped token (do not echo it):
  `kubectl create secret docker-registry regcred --docker-server=<registry> --docker-username=<user> --docker-password="$TOKEN" -n <ns>`
  (read `$TOKEN` from an environment variable or a file the user provides, not from chat). For ECR and similar, tokens expire; use a refresh mechanism or workload identity.
- Private CA: mount the CA bundle and configure the builder to trust it. Do not use "insecure registry" flags except for a local test registry the user confirms.
- Build context delivery: git URL (simplest, build tools can clone), object storage tarball with a signed URL, or a PVC. For local files, upload to a PVC or object store; avoid putting large contexts in ConfigMaps (1 MiB limit).
- Cache: use a **registry cache** (`--cache-to type=registry,ref=<repo>:buildcache` for BuildKit, `--cache` and `--cache-repo` for Kaniko, layer cache for Buildah) or a PVC. Without a cache every build starts cold.

### 4. Write the Job
Create the manifest in the user's repo (for example `deploy/build/` or `k8s/build/`), or in the scratchpad if they only want a one-off. Always include:
- `restartPolicy: Never`, `backoffLimit` of 0 or 1, `activeDeadlineSeconds`, `ttlSecondsAfterFinished`.
- Resource requests and limits (builds are memory hungry; start at 2 CPU and 4 Gi and adjust from logs; OOMKilled means raise it).
- `securityContext` as strict as the builder allows (`allowPrivilegeEscalation: false`, drop capabilities, `seccompProfile: RuntimeDefault`, non-root where supported).
- **Multi-arch:** by default run one Job per architecture on native nodes (`nodeSelector: kubernetes.io/arch`), push `<tag>-amd64` and `<tag>-arm64`, then merge them into a single manifest list under `<tag>` (see `references/job-templates.md` section 6). Use QEMU emulation only if there are no native nodes, and say it is slower and less reliable. Verify the final manifest lists both platforms.
- An init container or built-in git support for fetching source, with a pinned commit SHA.
- A tag from the commit SHA, and the digest written to the logs or a result file.

Read `references/job-templates.md` for starting manifests (BuildKit rootless, Buildah, Kaniko fork, Buildpacks) and adapt them; do not paste them unchanged without checking tool versions and flags.

### 5. Run and watch
```
kubectl apply -f job.yaml -n <ns>
kubectl logs -f job/<name> -n <ns>
kubectl get job,pods -n <ns>
kubectl describe pod -l job-name=<name> -n <ns>   # events: policy denials, OOMKilled, image pull errors
```
On success, record the pushed digest from the logs.

### 6. Verify
Confirm the image exists in the registry and matches: `crane digest <image>:<tag>` or `skopeo inspect docker://<image>:<tag>` (run as a pod or locally if available), and check that the manifest list has both `linux/amd64` and `linux/arm64`. Run a smoke test pod for each architecture with an arbitrary high UID, group 0, `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, dropped capabilities, and `readOnlyRootFilesystem: true` where the app allows it. If an OpenShift cluster is available, run it under the `restricted-v2` SCC. Report which of these checks you actually ran. If the user wants, scan it (`trivy image`, `grype`) and sign it (`cosign`, preferably keyless or with a KMS key); mention an SBOM (`syft`) for supply-chain evidence. Do not claim the image is "secure", only report scanner results.

### 7. Report
```
# Image build report
- Cluster/namespace: ...
- Builder and version, and why chosen: ...
- Source (repo, commit SHA) and Dockerfile: ...
- Image: <registry>/<repo>:<tag>@sha256:<digest>   (architectures: amd64, arm64)
- Dockerfile changes made for OpenShift / multi-arch (diff and reason for each): ...
- Compatibility checks run: arbitrary UID + group 0 / restricted-v2 / amd64 smoke / arm64 smoke (pass, fail, or not run, with reason)
- Duration, cache result: ...
- Verification: digest checked / scan result / signature
- Files created: manifests, secrets, RBAC (and what was cleaned up)
- Follow-ups: automation, caching, signing, policy changes needed
```

## Troubleshooting guide
| Symptom | Likely cause and fix |
|---|---|
| `violates PodSecurity "restricted"` | Builder needs more than the policy allows. Use a rootless mode with a user-namespace-enabled cluster, move the build to a namespace with `baseline`, or ask the cluster admin for a dedicated builder namespace. Do not weaken the policy yourself. |
| `operation not permitted`, mount, or `newuidmap` errors | Rootless needs user namespaces and suitable seccomp/AppArmor. Try Buildah with `--isolation=chroot` and `vfs` storage, or use a builder that does not need them. |
| `OOMKilled` | Raise the memory limit; reduce parallel stages; use cache mounts. |
| `401 unauthorized` / `denied` on push | Wrong secret name or mount path, token without push scope, expired token, or the repository does not exist yet (some registries need it created first). Check the secret's registry hostname matches exactly. |
| `x509: certificate signed by unknown authority` | Private CA: mount and trust the bundle. |
| `429 Too Many Requests` on base image pull | Registry rate limits: authenticate pulls, use a mirror or pull-through cache, or copy the base image to your registry. |
| `exec format error` at run time | Built for the wrong architecture; build for the node architecture or multi-arch. Check the Dockerfile for hard-coded amd64 downloads. |
| `Permission denied` only on OpenShift | The random UID cannot write a directory. `chgrp -R 0` and `chmod -R g=u` the writable paths in the Dockerfile. |
| `getpwuid` / "user not found" with a random UID | The app needs a passwd entry; make `/etc/passwd` group-writable and add the entry at start-up (see the reference), or avoid the lookup. |
| `Permission denied` binding port 80 or 443 | Non-root cannot bind ports under 1024; listen on 8080 or higher and map it in the Service. |
| Build very slow every time | No cache configured; add a registry cache. |
| Context not found / Dockerfile missing | Wrong `--context`/subpath or git ref; check the path inside the clone. |
| Job stuck `Pending` | Quota, node selector, or no capacity: `kubectl describe pod`. |

## Automation (when asked)
Wrap the Job in the project's CI, in Tekton or Argo Workflows, or in Shipwright; trigger on tags or main; pass the commit SHA; update the deployment manifest or GitOps repo with the new digest. Keep builds in a separate namespace and service account, with only push access to the one repository.

## Related skills
`security-code-review` (Dockerfile and supply-chain review), `scalability-reliability-testing` (deploy and rollout checks), `shell-scripting` for wrapper scripts.
