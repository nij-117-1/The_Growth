# SearXNG (shared search service)

A self-hosted [SearXNG](https://docs.searxng.org/) metasearch instance. The growth app uses it for web search, so results do not depend on DuckDuckGo blocking the server. SearXNG queries several engines and rotates away from any engine that is blocked.

This folder is self-contained. It can be deployed by any project in any cluster.

## What is here

| File | Purpose |
| --- | --- |
| `namespace.yaml` | Namespace `searxng` |
| `configmap.yaml` | `settings.yml`. Enables the JSON API the app calls, turns the bot limiter off |
| `deployment.yaml` | One SearXNG pod. Health checks on `/healthz` |
| `service.yaml` | ClusterIP `searxng:8080` |
| `kustomization.yaml` | Applies the four files above |

The secret key is not in git. It lives in the `searxng-secret` Secret.

## Deploy with Docker Compose (single VM)

Use this when the app runs on a VM with Docker instead of a cluster. It uses the same image and settings as the Kubernetes files.

Prerequisites: Docker with the Compose plugin, and `openssl`.

```bash
cd deploy/searxng

# 1. Create .env (git-ignored). The first run generates the secret for you:
cp -n .env.example .env && sed -i "s/^SEARXNG_SECRET=$/SEARXNG_SECRET=$(openssl rand -hex 32)/" .env && chmod 600 .env

# 2. Start, and check health
docker compose up -d
docker compose ps                       # STATUS should show "healthy"
curl -s http://127.0.0.1:8888/healthz   # 200
```

Files: `docker-compose.yml`, `settings.yml` (mounted read-only; same as `configmap.yaml`), `.env.example`.

The port is bound to `127.0.0.1:8888` by default, so only this VM can reach it. The app uses `SEARXNG_API_URL=http://127.0.0.1:8888`. To allow other machines, set `SEARXNG_HOST_BIND=0.0.0.0` in `.env` and put a firewall or reverse proxy in front. SearXNG has no login.

Common commands:

```bash
docker compose logs -f searxng          # logs
docker compose pull && docker compose up -d   # upgrade (check release notes first)
docker compose down                     # stop (keeps .env)
```

## Deploy to a cluster

Prerequisites: `kubectl` with create rights on a namespace, and `openssl`.

```bash
cd deploy/searxng

# 1. Namespace and secret (once per cluster). The secret is never committed.
kubectl apply -f namespace.yaml
kubectl create secret generic searxng-secret -n searxng \
  --from-literal=SEARXNG_SECRET="$(openssl rand -hex 32)"

# 2. Deploy and wait
kubectl apply -k .
kubectl rollout status deploy/searxng -n searxng --timeout=300s
```

To change the secret later, delete it and create it again, then run `kubectl rollout restart deploy/searxng -n searxng`.

## Verify

From any pod or machine that can reach the service:

```bash
curl -s http://searxng.searxng.svc.cluster.local:8080/healthz          # 200
curl -s "http://searxng.searxng.svc.cluster.local:8080/search?q=python+tutorial&format=json" \
  | head -c 300                                                         # JSON with "results"
```

If the JSON call returns `403`, the `json` format is missing from `search.formats` in `configmap.yaml`.

Some engines may show as unresponsive (for example DuckDuckGo with a CAPTCHA). That is normal. The `unresponsive_engines` field lists them, and the other engines still return results.

## Point the app at it

Set `SEARXNG_API_URL` to a URL that the **app's** machine can reach. This is the only setting that changes between machines.

| Where the app runs | `SEARXNG_API_URL` |
| --- | --- |
| Pod in the same cluster | `http://searxng.searxng.svc.cluster.local:8080` |
| Laptop or another machine, with port-forward | `http://127.0.0.1:8888` (after the command below) |
| Another machine with an ingress or internal host | `https://search.example.internal` (your host) |

Port-forward for a machine outside the cluster:

```bash
kubectl -n searxng port-forward svc/searxng 8888:8080
```

Then set the app's environment. Keep this in each machine's `.env` (never commit it):

```bash
SEARXNG_API_URL=http://127.0.0.1:8888
```

The app reads these in `webui/src/features/utilities/web-search/lib/searxng.ts` and `webui/src/features/learning/resource-suggestor/lib/web-context.ts`. The template is `webui/.env.example`. The growth app's ConfigMap is `webui/k8s/configmap.yaml`.

## Expose it to other machines (optional)

This folder does not create an ingress, because ingress classes and hostnames differ per cluster. To expose it, add an Ingress that routes your host to `svc/searxng:8080`, and put it behind your auth or network policy. SearXNG has no login of its own, so do not expose it to the public internet without a reason.

## Upgrade and pin

The Deployment uses `docker.io/searxng/searxng:latest`. For production, pin a release tag:

```bash
kubectl -n searxng set image deploy/searxng searxng=docker.io/searxng/searxng:<tag>
```

Check the release notes before you upgrade. Settings can change between releases.

## Remove

```bash
kubectl delete -k deploy/searxng/
kubectl delete secret searxng-secret -n searxng
kubectl delete namespace searxng
```
