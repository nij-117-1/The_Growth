# Dockerfile compatibility: OpenShift, amd64 and arm64

Goal: one Dockerfile that builds a working image for `linux/amd64` and `linux/arm64`, and that runs under OpenShift's default `restricted-v2` SCC (and any other cluster with a restricted Pod Security policy). Make the smallest change that fixes each problem, keep the app's behaviour, and list every change in the report. Verify details against the current OpenShift image guidelines and the base image's docs.

Contents: 1 How OpenShift runs containers, 2 Checklist, 3 Patterns, 4 Multi-arch, 5 Language notes, 6 Testing

## 1. How OpenShift runs containers
- The container starts as an **arbitrary UID** from a range assigned to the project, unknown at build time, and with **GID 0 (root group)**. A `USER` set in the image is ignored unless an SCC allows it.
- So: do not rely on a specific UID owning files, do not run as root, and give group 0 the same permissions as the owner on every path the app writes to.
- No privileged mode, no extra capabilities, no host paths, and no ports below 1024.
- The random UID usually has no `/etc/passwd` entry and no home directory.

## 2. Checklist (fix what fails)
- [ ] Final stage has `USER <numeric non-zero UID>` (a number, not a name, so `runAsNonRoot` can verify it). OpenShift will override it, but other clusters use it.
- [ ] Every directory the app writes to (data, cache, logs, tmp, uploads, build output, `.next/cache`, `~/.cache`, `~/.npm`) is owned by group 0 with `g=u` permissions.
- [ ] Application listens on a port **above 1024** (for example 8080), configurable by env var; `EXPOSE` matches.
- [ ] No `sudo`, `su`, `setcap`, `gosu`-style steps at run time that require root; no `chown` at start-up (the user cannot).
- [ ] No writes to the root filesystem at run time other than declared volumes or `/tmp`, so `readOnlyRootFilesystem: true` can work; use `emptyDir` mounts for the rest.
- [ ] `HOME` set to a writable directory (for example `/home/app` or `/tmp`) because the random UID has no home.
- [ ] If the app or a library looks up the current user, `/etc/passwd` handling is in place (pattern below).
- [ ] No package installs or downloads at container start; everything is in the image.
- [ ] No hard-coded architecture in the Dockerfile or scripts (`amd64`, `x86_64`, `linux-x64` download URLs).
- [ ] Base image is multi-arch and maintained; pinned by version (and digest for production); small (slim, distroless, or UBI minimal if the user wants Red Hat support).
- [ ] No secrets in layers, build args, or `ENV`; `.dockerignore` excludes `.git`, `.env`, local data, and `node_modules`.
- [ ] Health checks are Kubernetes probes, not Docker `HEALTHCHECK` (harmless, but unused); the app exposes a health endpoint on the non-privileged port.
- [ ] Graceful shutdown: the entrypoint uses `exec` form (so the app receives SIGTERM) or a tiny init such as `tini`; avoid a shell wrapper that swallows signals.
- [ ] Labels for source and version (`org.opencontainers.image.*`), and for OpenShift catalog use, `io.openshift.*` where relevant.

## 3. Patterns

### Arbitrary UID with group 0
```dockerfile
FROM <base>
ARG APP_UID=1001
WORKDIR /app
COPY --chown=${APP_UID}:0 . /app
# Writable paths: group 0 gets the same rights as the owner
RUN mkdir -p /app/data /app/.cache /home/app \
 && chgrp -R 0 /app /home/app \
 && chmod -R g=u /app /home/app
ENV HOME=/home/app
USER ${APP_UID}
```

### Random UID with no passwd entry (only if the app needs a username)
```dockerfile
RUN chmod g=u /etc/passwd
COPY entrypoint.sh /usr/local/bin/entrypoint.sh
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["./start"]
```
`entrypoint.sh`:
```sh
#!/bin/sh
set -eu
if ! whoami >/dev/null 2>&1; then
  if [ -w /etc/passwd ]; then
    echo "app:x:$(id -u):0:app user:${HOME}:/sbin/nologin" >> /etc/passwd
  fi
fi
exec "$@"
```
Only add this if something fails without it. Many apps do not need it.

### Non-privileged port
Change the server's listen port to 8080 (env var such as `PORT`), `EXPOSE 8080`, and update the Service `targetPort`. Reverse proxies such as nginx also need writable `/var/cache/nginx`, `/var/run`, and a pid file location in a writable path; prefer an `nginx-unprivileged` style base image.

### Multi-stage build to shrink the final image
Build in a full image, copy only the artifacts into a minimal final stage that runs as non-root. This also removes build tools and reduces the attack surface.

## 4. Multi-arch
- Base images must publish both `linux/amd64` and `linux/arm64`; check with `crane manifest <base>` or `skopeo inspect --raw`.
- Use the automatic build arguments instead of hard-coding:
```dockerfile
ARG TARGETARCH
RUN case "${TARGETARCH}" in \
      amd64) A=x86_64 ;; \
      arm64) A=aarch64 ;; \
      *) echo "unsupported arch ${TARGETARCH}" >&2; exit 1 ;; \
    esac \
 && curl -fsSLO "https://example.com/tool-${A}.tar.gz" \
 && echo "<sha256 for ${A}>  tool-${A}.tar.gz" | sha256sum -c -
```
(Always verify the checksum of downloaded binaries; keep a checksum per architecture.)
- Native dependencies (compiled npm modules, Python wheels, Rust and C extensions) must have arm64 builds or compile there; `npm ci` and `pip install` run on the target architecture inside the build, so build each architecture on a native node when possible.
- Do not copy prebuilt binaries or `node_modules` from the host into the image.
- Cross-compile (Go `GOARCH=$TARGETARCH`, Rust targets) only if a native builder is unavailable.
- Check that every tool used at run time (browsers, ffmpeg, database clients, fonts) exists for arm64.

## 5. Language notes
- **Node.js / Next.js:** use the `standalone` output where it fits, run `node server.js` as non-root on port 8080 or 3000, set `HOSTNAME=0.0.0.0`, make `.next/cache` and any data directory writable by group 0, and keep `NEXT_TELEMETRY_DISABLED=1`. Install dependencies with `npm ci` in the build stage. Embedded database files and user data must live on a mounted volume writable by group 0 (and an embedded single-file database limits scaling to one writer).
- **Python:** `PYTHONDONTWRITEBYTECODE=1`, a virtualenv or `--target` install owned by group 0, `HOME` set, bind to a high port; wheels for arm64 may need build dependencies in the build stage.
- **Java:** use a JRE image; set `-XX:MaxRAMPercentage`; writable `/tmp` as a volume if the root is read-only.
- **Go and Rust:** static binaries on a distroless or scratch base, with CA certificates and non-root numeric `USER`.

## 6. Testing the result
1. Build both architectures and publish a manifest list; confirm both platforms with `crane manifest`.
2. Run on each architecture with a hostile-by-default security context:
```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 1000710000      # arbitrary high UID, not the one in the image
  runAsGroup: 0
  allowPrivilegeEscalation: false
  capabilities: { drop: ["ALL"] }
  seccompProfile: { type: RuntimeDefault }
  readOnlyRootFilesystem: true   # add emptyDir mounts for paths that must be writable
```
3. Check the pod reaches Ready, the health endpoint answers, a request that writes data succeeds, and logs show no permission errors. Repeat with a second, different UID.
4. If an OpenShift cluster is available, deploy to a test project with the default SCC and confirm it is admitted under `restricted-v2` (`oc get pod <pod> -o yaml | grep scc`). If none is available, say that OpenShift admission was not tested.
5. Record what you ran. "Compatible" means these checks passed, not that the image is guaranteed to work in every OpenShift setup (custom SCCs and admission policies vary).
