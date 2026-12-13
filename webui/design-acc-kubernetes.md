# Kubernetes Resource Creation Patterns

This document codifies the standard patterns used when creating Kubernetes resources (pods/workspaces, deployments, model deployments, services, PVCs, etc.) across the application. Use this as a reference when building new resource creation flows.

---

## 1. Architecture Overview

Every K8s resource creation flow follows the same layered architecture:

```
Client Form Component
  │  (useState for fields, manual validation, toast for errors)
  │
  ▼
Server Action ('use server')
  │  validateIdentity() → requireAdmin() → build body → k8sRequest()
  │
  ▼
K8s API Client (k8sRequest)
  │  Direct HTTPS to Kubernetes API server (in-cluster or env var auth)
  │
  ▼
YAML Template (data/templates/*.yaml)
  │  {{PLACEHOLDER}} substitution → js-yaml parse → JSON body
```

---

## 2. Server Action Pattern

Every server action follows this exact structure:

```typescript
'use server';

import { validateIdentity } from '@/features/identity/lib/auth-guard';
import { k8sRequest } from '@/features/kubernetes/common/lib/k8s-client';

function requireAdmin(identity: { groups?: string[] }): void {
  if (!identity.groups?.includes('admin')) {
    throw new Error('Unauthorized: admin access required');
  }
}

export async function createSomething(input: Input): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Auth
    const identity = await validateIdentity();
    requireAdmin(identity);

    // 2. Build resource body (template or inline JSON)
    const body = await applyTemplate('template-name.yaml', { KEY: value, ... });

    // 3. POST to K8s API
    await k8sRequest('/api/v1/namespaces/{ns}/resources', {
      method: 'POST',
      body: JSON.stringify(body),
    });

    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Failed to create' };
  }
}
```

### Return types

| Pattern | Return type | Used by |
|---|---|---|
| Simple success/error | `Promise<{ success: boolean; error?: string }>` | PVC, Service, ConfigMap, Namespace dialogs |
| Resource info | `Promise<{ name: string; ingressUrl?: string }>` | Workspace creation |
| Resource identifiers | `Promise<{ name: string; namespace: string; pvcName: string }>` | NIM, NemoClaw deployments |
| Resource name only | `Promise<{ name: string }>` | AIOps vLLM deployment |

---

## 3. YAML Template System

All complex deployments use YAML templates stored in `data/templates/`. This separates Kubernetes manifests from application logic.

### Template location

```
data/templates/
├── workspace-deployment.yaml
├── workspace-service.yaml
├── workspace-ingress.yaml
├── workspace-pvc.yaml
├── nim-deployment.yaml
├── nim-service.yaml
├── nim-pvc.yaml
├── llm-deployment.yaml
├── llm-service.yaml
├── llm-service-monitor.yaml
├── nemoclaw-configmap.yaml
├── nemoclaw-deployment.yaml
├── nemoclaw-service.yaml
├── nemoclaw-pvc.yaml
├── nemoclaw-network-policy.yaml
└── ...
```

### Placeholder syntax

Templates use `{{PLACEHOLDER_NAME}}` for variable substitution:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{NAME}}
  namespace: {{NAMESPACE}}
  labels:
    app: {{NAME}}
    app.kubernetes.io/managed-by: {{MANAGED_BY}}
spec:
  replicas: 1
  selector:
    matchLabels:
      app: {{NAME}}
  template:
    spec:
      containers:
        - name: main
          image: {{IMAGE}}
          resources:
            limits:
              nvidia.com/gpu: {{GPU_COUNT}}
```

### Template processing utilities

Defined in `features/workspace/actions/index.ts` (also duplicated in NIM and NemoClaw actions):

```typescript
// Replace {{KEY}} placeholders with values
export function replacePlaceholders(template: string, values: Record<string, string>): string

// Read template file, substitute placeholders, parse YAML to object
export async function applyTemplate(templateFile: string, values: Record<string, string>): Promise<Record<string, unknown>>

// Same as applyTemplate but also injects volume mounts into pod spec
export async function buildDeploymentBody(templateFile: string, values: Record<string, string>, mounts: { claimName: string; mountPath: string }[]): Promise<Record<string, unknown>>
```

---

## 4. Resource Creation Order

Multi-resource deployments create resources sequentially in dependency order:

| Flow | Creation Order |
|---|---|
| **Workspace** | Deployment → Service → Ingress (optional) |
| **NIM Model** | PVC → Deployment → Service |
| **NemoClaw** | ConfigMap → PVC → Deployment → Service → NetworkPolicy (optional) |
| **AIOps vLLM** | Deployment → Service → ServiceMonitor (optional) |
| **Workspace PVC** | PVC only (standalone) |
| **Workspace Service** | Service → Ingress (optional) |

PVCs are always created first when model cache or persistent storage is required, because deployments depend on them.

---

## 5. Naming Conventions

### Resource naming

| Flow | Pattern | Example |
|---|---|---|
| Workspace | `slugify(userInput)` | `my-notebook` |
| NIM | `buildResourceName(modelId, category)` | `nvidia-llama-3_1-8b-instruct` |
| NemoClaw | `nemoclaw-{slugify(instanceName)}` | `nemoclaw-support-agent` |
| AIOps vLLM | `llm-deploy-{slugify(modelId)}` | `llm-deploy-llama-3-8b` |
| Workspace PVC | User-provided name | `my-pvc` |
| NIM PVC | `nim-cache-{slug}` | `nim-cache-llama-3_1-8b-instruct` |
| NemoClaw PVC | `nemoclaw-state-{slug}` | `nemoclaw-state-support-agent` |

### Slugify function

Used across all flows (duplicated in each feature):

```typescript
function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
}
```

---

## 6. Labeling Strategy

All resources use the `app.kubernetes.io/managed-by` label as the primary discriminator for filtering:

| Feature | `managed-by` value | Additional labels |
|---|---|---|
| Workspace | `workspace` | `workspace-type: jupyter\|code-server` |
| NIM | `nvidia-nim` | `nvidia-nim-model: <slug>` |
| NemoClaw | `nemoclaw` | `nemoclaw-agent-type: <type>` |
| AIOps | `aiops` | `aiops-model-id: <modelId>` |

### Standard label set

Every deployment gets these labels on both `metadata` and `spec.template.metadata`:

```yaml
labels:
  app: {NAME}
  app.kubernetes.io/managed-by: {MANAGED_BY}
  # Feature-specific labels...
```

### Filtering resources

List operations use label selectors:

```typescript
const labelSelector = encodeURIComponent('app.kubernetes.io/managed-by=workspace');
await k8sRequest(`/apis/apps/v1/namespaces/${ns}/deployments?labelSelector=${labelSelector}`);
```

---

## 7. K8s API Client

All Kubernetes API calls go through `k8sRequest()` in `features/kubernetes/common/lib/k8s-client.ts`.

### Authentication modes

| Mode | Config source | Use case |
|---|---|---|
| Env vars | `KUBERNETES_API_SERVER` + `KUBERNETES_API_TOKEN` | External cluster access |
| In-cluster | Service account at `/var/run/secrets/kubernetes.io/` | Running inside K8s pod |

### API path conventions

| Resource | API Path |
|---|---|
| Namespace | `/api/v1/namespaces/{ns}` |
| Deployment | `/apis/apps/v1/namespaces/{ns}/deployments` |
| Service | `/api/v1/namespaces/{ns}/services` |
| PVC | `/api/v1/namespaces/{ns}/persistentvolumeclaims` |
| ConfigMap | `/api/v1/namespaces/{ns}/configmaps` |
| Ingress | `/apis/networking.k8s.io/v1/namespaces/{ns}/ingresses` |
| NetworkPolicy | `/apis/networking.k8s.io/v1/namespaces/{ns}/networkpolicies` |
| Secret | `/api/v1/namespaces/{ns}/secrets` |
| ServiceMonitor | `/apis/monitoring.coreos.com/v1/namespaces/{ns}/servicemonitors` |

---

## 8. Form Patterns

Two UI paradigms coexist for resource creation:

### Pattern A: Full-page forms

Used for complex flows: workspace creation, AIOps vLLM deployment.

**Characteristics:**
- Composable sub-components for logical sections
- `useState` for each field (no react-hook-form)
- Manual imperative validation with `toast.error()` on failure
- `useState<boolean>` for loading state
- `<form onSubmit={handleSubmit}>` with native form submission
- Cancel button navigates back via `router.back()`

**File structure:**
```
features/<name>/components/
├── <name>-create-form.tsx              # Orchestrator (state + submit handler)
├── <name>-create-basic-fields.tsx      # Section: name, type selector
├── <name>-create-image-selector.tsx    # Section: image preset + custom
├── <name>-create-resources.tsx         # Section: CPU, memory, GPU, port
├── <name>-create-volume-mounts.tsx     # Section: PVC mount rows
└── <name>-create-service-type.tsx      # Section: service type selector
```

**Example orchestrator pattern:**
```tsx
'use client';
import { useState } from 'react';
import { toast } from 'sonner';

export function FeatureCreateForm() {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  // ... more useState for each field

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { toast.error('Name is required'); return; }

    setLoading(true);
    try {
      const result = await createFeature({ name, ... });
      toast.success(`Created "${result.name}"`);
      router.push('/feature');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Sub-components receiving values + handlers as props */}
      <BasicFields name={name} onNameChange={setName} disabled={loading} />
      <ResourceFields ... disabled={loading} />
      <Button type="submit" disabled={loading}>
        {loading ? <Loader2 className="animate-spin" /> : <Rocket />}
        Deploy
      </Button>
    </form>
  );
}
```

### Pattern B: Dialog-based forms

Used for simpler operations: PVC, Service, ConfigMap, Namespace, NIM, NemoClaw.

**Characteristics:**
- Wrapped in `<Dialog>` / `<DialogContent>`
- `useTransition` for loading state (alternative to `useState<boolean>`)
- Dynamic row management for key/value or port configurations
- Closes dialog on success, calls `onSuccess()` callback for parent refresh
- Optional YAML preview tabs alongside form

**Example dialog pattern:**
```tsx
'use client';
import { useTransition } from 'react';

export function FeatureCreateDialog({ open, onOpenChange, onSuccess }) {
  const [isPending, startTransition] = useTransition();

  function handleCreate() {
    startTransition(async () => {
      const result = await createResource({ ... });
      if (result.success) {
        toast.success('Created');
        onOpenChange(false);
        onSuccess();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Create Resource</DialogTitle></DialogHeader>
        {/* Form fields */}
        <DialogFooter>
          <Button disabled={isPending}>{isPending ? 'Creating...' : 'Create'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

---

## 9. Error Handling

### Server-side

All server actions wrap K8s API calls in try/catch and return structured errors:

```typescript
// "Already exists" is NOT an error — silently ignore
try {
  await k8sRequest(path, { method: 'POST', body });
} catch (err) {
  const msg = err instanceof Error ? err.message : 'Resource creation failed';
  if (!msg.includes('already exists')) {
    throw new Error(`Failed to create Resource: ${msg}`);
  }
}

// For pre-flight checks (secrets, namespaces), throw immediately
try {
  await k8sRequest(`/api/v1/namespaces/${ns}/secrets/ngc-image-pull-secret`);
} catch {
  throw new Error("Secret 'ngc-image-pull-secret' not found. Please create NIM secrets first.");
}
```

### Client-side

Forms use `sonner` toast for all feedback:

```typescript
toast.success(`Deployment "${result.name}" created`);
toast.error(err instanceof Error ? err.message : 'Failed to deploy');
```

### Validation

Manual and imperative — no form library in K8s flows:

```typescript
if (!name.trim()) { toast.error('Name is required'); return; }
if (!/^\d+[KMGTkmgti]*$/.test(storage)) {
  toast.error('Invalid storage size. Use format like 10Gi, 100M, 1Ti');
  return;
}
```

---

## 10. Namespace Configuration

Each feature reads its target namespace from environment variables via a config module:

| Feature | Config function | Env var |
|---|---|---|
| Workspace | `getWorkspaceNamespace()` | `WORKSPACE_NAMESPACE` |
| NIM | `getNimDeployNamespace()` | From NIM config |
| NemoClaw | `getNemoclawNamespace()` | From NemoClaw config |
| AIOps | `getAIOpsNamespace()` | From AIOps config |

Namespace creation is a pre-requisite step if the namespace doesn't exist. Each feature has a `checkXxxNamespace()` + `createXxxNamespace()` pair.

---

## 11. Secret Pre-requisites

Some deployments require pre-existing secrets:

| Feature | Required secrets | Check pattern |
|---|---|---|
| NIM | `ngc-image-pull-secret`, `ngc-api` | Pre-flight check before resource creation |
| NemoClaw | `ngc-image-pull-secret` | Pre-flight check before resource creation |
| AIOps vLLM | Optional `HUGGING_FACE_HUB_TOKEN` | Conditional env var injection |

---

## 12. Resource Cleanup

Deletion follows reverse creation order (Ingress → Service → Deployment → PVC):

```typescript
export async function deleteFeatureResource(name: string): Promise<void> {
  const ns = getNamespace();
  // Delete in reverse dependency order
  await k8sRequest(`/apis/networking.k8s.io/v1/namespaces/${ns}/ingresses/${name}`, { method: 'DELETE' }).catch(() => {});
  await k8sRequest(`/api/v1/namespaces/${ns}/services/${name}`, { method: 'DELETE' }).catch(() => {});
  await k8sRequest(`/apis/apps/v1/namespaces/${ns}/deployments/${name}`, { method: 'DELETE' }).catch(() => {});
  await k8sRequest(`/api/v1/namespaces/${ns}/persistentvolumeclaims/${name}`, { method: 'DELETE' }).catch(() => {});
}
```

Each `.catch(() => {})` silently ignores errors for resources that may not exist.

---

## 13. Checklist: Adding a New Resource Creation Flow

When building a new K8s resource creation feature:

- [ ] **Types:** Define input types in `features/<name>/types.ts`
- [ ] **Config:** Create `features/<name>/lib/config.ts` with namespace getter
- [ ] **Templates:** Add YAML templates to `data/templates/<name>-*.yaml` with `{{PLACEHOLDERS}}`
- [ ] **Server action:** Create `features/<name>/actions/<name>-actions.ts` with:
  - `validateIdentity()` + `requireAdmin()` auth guard
  - `applyTemplate()` to build K8s body from YAML
  - `k8sRequest()` to POST to K8s API
  - Structured return type
  - "Already exists" error swallowing
- [ ] **Form UI:** Create form component (full-page or dialog depending on complexity)
- [ ] **Validation:** Add manual field validation with `toast.error()` feedback
- [ ] **Loading state:** Use `useState<boolean>` (full-page) or `useTransition` (dialog)
- [ ] **Labels:** Apply `app.kubernetes.io/managed-by: <feature-name>` to all resources
- [ ] **Navigation:** Add route + nav entry to sidebar and `data/db.json`
