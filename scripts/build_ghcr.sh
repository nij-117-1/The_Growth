#!/usr/bin/env bash
# Starts the "Docker publish" GitHub Actions workflow manually, which builds
# webui/Dockerfile and pushes it to ghcr.io/nij-117-1/growth-webui.
#
# Usage:
#   ./build_ghcr.sh            # build the v1 branch
#   ./build_ghcr.sh main       # build another branch (must contain the workflow)
#
# Auth: needs a GitHub token with "Actions: Read and write" on
# nij-117-1/The_Growth (fine-grained PAT). Provide it with GITHUB_TOKEN in the
# environment, or it will be asked for silently. The token is never printed.

set -euo pipefail

OWNER="nij-117-1"
REPO="The_Growth"
WORKFLOW="docker-publish.yml"
REF="${1:-v1}"

if [[ -z "${GITHUB_TOKEN:-}" ]]; then
  read -r -s -p "GitHub token (input hidden): " GITHUB_TOKEN
  echo
fi
if [[ -z "${GITHUB_TOKEN}" ]]; then
  echo "error: no token provided" >&2
  exit 1
fi

url="https://api.github.com/repos/${OWNER}/${REPO}/actions/workflows/${WORKFLOW}/dispatches"
body="{\"ref\":\"${REF}\"}"

status=$(curl -sS -o "${TMPDIR:-/tmp}/build_ghcr_response.txt" -w '%{http_code}' \
  -X POST "$url" \
  -H "Accept: application/vnd.github+json" \
  -H "Authorization: Bearer ${GITHUB_TOKEN}" \
  -H "X-GitHub-Api-Version: 2022-11-28" \
  -H "Content-Type: application/json" \
  -d "$body" || true)

if [[ "$status" == "204" ]]; then
  echo "Build started for ref '${REF}'."
  echo "Watch it at: https://github.com/${OWNER}/${REPO}/actions/workflows/${WORKFLOW}"
  echo "Image will be pushed to: ghcr.io/${OWNER}/growth-webui"
else
  echo "error: GitHub returned HTTP ${status}" >&2
  cat "${TMPDIR:-/tmp}/build_ghcr_response.txt" >&2 || true
  echo >&2
  exit 1
fi
