# Job templates (starting points)

These are patterns, not drop-in files. Before use, check the tool's current docs for image tags, flags, and required security settings, then pin versions. Replace every `<placeholder>`. Never put credentials in the manifest.

Contents: 1 Common pieces, 2 BuildKit rootless, 3 Buildah, 4 Kaniko (Chainguard fork or self-built), 5 Buildpacks, 6 Multi-arch, 7 Useful checks

## 1. Common pieces

Registry secret (value comes from an env var or file, not typed into chat):
```
kubectl create secret docker-registry regcred \
  --docker-server=<registry> --docker-username=<user> \
  --docker-password="$REGISTRY_TOKEN" -n <build-namespace>
```

Minimal RBAC for whoever starts and watches builds:
```yaml
apiVersion: v1
kind: ServiceAccount
metadata: { name: image-builder, namespace: <build-namespace> }
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: { name: build-runner, namespace: <build-namespace> }
rules:
  - apiGroups: ["batch"]
    resources: ["jobs"]
    verbs: ["create", "get", "list", "watch", "delete"]
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]
```

Quota to keep builds from starving the cluster:
```yaml
apiVersion: v1
kind: ResourceQuota
metadata: { name: build-quota, namespace: <build-namespace> }
spec:
  hard: { requests.cpu: "8", requests.memory: 16Gi, limits.cpu: "16", limits.memory: 32Gi, count/jobs.batch: "10" }
```

Docker config mount used by the builders (the secret's key is `.dockerconfigjson`; most tools expect a file named `config.json` in a directory):
```yaml
volumes:
  - name: docker-config
    secret:
      secretName: regcred
      items: [{ key: .dockerconfigjson, path: config.json }]
```

## 2. BuildKit rootless (`buildctl-daemonless.sh`)

Needs user namespaces or relaxed seccomp/AppArmor depending on the cluster. Check current BuildKit docs for the exact security settings (the rootless image documents them) and whether `hostUsers: false` is supported on your cluster.
```yaml
apiVersion: batch/v1
kind: Job
metadata: { name: build-<app>-<sha>, namespace: <build-namespace> }
spec:
  backoffLimit: 0
  activeDeadlineSeconds: 1800
  ttlSecondsAfterFinished: 3600
  template:
    spec:
      restartPolicy: Never
      serviceAccountName: image-builder
      # hostUsers: false          # if the cluster supports user namespaces (Kubernetes 1.33+)
      containers:
        - name: buildkit
          image: moby/buildkit:<version>-rootless
          env:
            - { name: BUILDKITD_FLAGS, value: "--oci-worker-no-process-sandbox" }
            - { name: DOCKER_CONFIG, value: /home/user/.docker }
          command: ["buildctl-daemonless.sh"]
          args:
            - build
            - --frontend=dockerfile.v0
            - --opt
            - context=https://github.com/<org>/<repo>.git#<commit-sha>
            - --opt
            - filename=Dockerfile
            - --output
            - type=image,name=<registry>/<repo>:<sha>,push=true
            - --export-cache
            - type=registry,ref=<registry>/<repo>:buildcache,mode=max
            - --import-cache
            - type=registry,ref=<registry>/<repo>:buildcache
          securityContext:
            runAsUser: 1000
            runAsGroup: 1000
            allowPrivilegeEscalation: false
            seccompProfile: { type: Unconfined }     # often required for rootless; confirm against policy
          resources:
            requests: { cpu: "2", memory: 4Gi }
            limits: { cpu: "4", memory: 8Gi }
          volumeMounts:
            - { name: docker-config, mountPath: /home/user/.docker }
            - { name: buildkitd, mountPath: /home/user/.local/share/buildkit }
      volumes:
        - name: docker-config
          secret: { secretName: regcred, items: [{ key: .dockerconfigjson, path: config.json }] }
        - name: buildkitd
          emptyDir: {}
```
If the namespace enforces `restricted`, `seccompProfile: Unconfined` will be rejected; use user namespaces, a different builder, or a dedicated builder namespace approved by the cluster admin.

## 3. Buildah

Good when you cannot get user namespaces: chroot isolation with `vfs` storage works with few privileges but is slower.
```yaml
containers:
  - name: buildah
    image: quay.io/buildah/stable:<version>
    command: ["/bin/bash", "-ceu"]
    args:
      - |
        git clone https://github.com/<org>/<repo>.git /work && cd /work && git checkout <commit-sha>
        buildah --storage-driver=vfs bud --isolation=chroot \
          --layers --cache-from=<registry>/<repo>-cache --cache-to=<registry>/<repo>-cache \
          -f Dockerfile -t <registry>/<repo>:<sha> .
        buildah --storage-driver=vfs push --digestfile=/tmp/digest \
          --authfile=/auth/config.json <registry>/<repo>:<sha>
        echo "pushed digest: $(cat /tmp/digest)"
    securityContext:
      runAsUser: 1000
      allowPrivilegeEscalation: false
      capabilities: { drop: ["ALL"], add: ["SETUID", "SETGID"] }   # confirm what your policy allows
    volumeMounts:
      - { name: docker-config, mountPath: /auth }
      - { name: work, mountPath: /work }
```
(Add `emptyDir` volumes for `work` and for Buildah's storage if the image's home is read-only. The git clone line needs `git` in the image or an init container; check it.)

## 4. Kaniko (legacy path)

The Google repository is archived (June 2025). If you use it, prefer the Chainguard-maintained fork or an image you build from source, pin by digest, and plan to move to BuildKit or Buildah. It runs as root inside its container.
```yaml
containers:
  - name: kaniko
    image: <your-trusted-kaniko-image>@sha256:<digest>
    args:
      - --context=git://github.com/<org>/<repo>.git#refs/heads/<branch>#<commit-sha>
      - --dockerfile=Dockerfile
      - --destination=<registry>/<repo>:<sha>
      - --digest-file=/dev/termination-log
      - --cache=true
      - --cache-repo=<registry>/<repo>-cache
    volumeMounts:
      - { name: docker-config, mountPath: /kaniko/.docker }
```
`--digest-file=/dev/termination-log` lets you read the digest with `kubectl get pod ... -o jsonpath='{.status.containerStatuses[0].state.terminated.message}'`.

## 5. Buildpacks (no Dockerfile)

Options: run the `pack` CLI or the lifecycle `creator` in a Job (rootless, needs a registry for the builder and run images), or install **kpack** / use **Shipwright** with the Buildpacks strategy for in-cluster builds triggered by CRDs. Use a pinned, maintained builder (for example Paketo or Google builder), and check its docs for the supported languages and current tags. Other no-daemon tools: `ko` (Go, `ko build --push`), Jib (`mvn jib:build` or Gradle, no Docker needed).

## 6. Multi-arch (amd64 and arm64, the default for this skill)
- Best: one native Job per architecture (nodeSelector `kubernetes.io/arch`), each pushing `<tag>-amd64` and `<tag>-arm64`, then a final small Job merges them into `<tag>`. For example with Buildah:
  `buildah manifest create <repo>:<tag>` then `buildah manifest add <repo>:<tag> docker://<repo>:<tag>-amd64` and `... <tag>-arm64`, then `buildah manifest push --all <repo>:<tag> docker://<registry>/<repo>:<tag>`. Alternatives: `crane index append`, `manifest-tool`, or `docker buildx imagetools create`. Check each tool's current syntax.
- Template: copy the Job once per architecture, change `metadata.name`, `nodeSelector: {kubernetes.io/arch: amd64|arm64}`, and the pushed tag suffix. Make the merge Job start only after both succeed (Argo/Tekton dependency, or run it manually after `kubectl wait --for=condition=complete job/<amd64> job/<arm64>`).
- If the cluster only has one architecture, use a BuildKit/Buildah build with `--platform linux/amd64,linux/arm64` and QEMU binfmt (needs node-level setup, usually privileged), or build the other architecture on an external native runner. State which you used.
- QEMU emulation works but can be 5 to 20 times slower and is flaky for some builds; it also needs binfmt set up on the node, which usually needs privileges.

## 7. Useful checks
```
kubectl auth can-i create jobs -n <ns>
kubectl get ns <ns> --show-labels | tr ',' '\n' | grep pod-security
kubectl get pod -l job-name=<job> -n <ns> -o wide
kubectl describe pod -l job-name=<job> -n <ns> | sed -n '/Events/,$p'
kubectl logs job/<job> -n <ns> --tail=200
crane digest <registry>/<repo>:<sha>             # or: skopeo inspect docker://<registry>/<repo>:<sha>
crane manifest <registry>/<repo>:<sha> | head    # check platforms
```
