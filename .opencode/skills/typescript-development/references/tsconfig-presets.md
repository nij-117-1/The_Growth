# tsconfig presets

Starting points, not tested against your project. Run `npx tsc --noEmit` after adopting one and fix what it reports. Check the installed TypeScript version, because option names and defaults change between releases.

## Node service or library (ESM, NodeNext)
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2023"],
    "types": ["node"],

    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,

    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true,

    "outDir": "dist",
    "rootDir": "src",
    "declaration": true,
    "sourceMap": true
  },
  "include": ["src"],
  "exclude": ["dist", "node_modules"]
}
```
`package.json` needs `"type": "module"`. Relative imports use `.js` extensions in source.

## Bundled app or tool (Vite, esbuild, tsup, Next.js)
Let the bundler emit; TypeScript only checks.
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```
Next.js generates its own `tsconfig.json`. Add the strict options to it; do not replace it. See `nextjs-development`.

## Separate configs for tests and builds
Use a base file and extend it so test files get Vitest types without leaking them into the build:
```json
// tsconfig.build.json
{ "extends": "./tsconfig.json", "exclude": ["**/*.test.ts", "tests"] }
```

## What the strict options buy you
- `noUncheckedIndexedAccess`: `arr[0]` and `record[key]` are `T | undefined`, which catches real out-of-range bugs.
- `exactOptionalPropertyTypes`: `{ a?: string }` does not accept an explicit `undefined`. This one is noisy on older code; adopt it in new projects first.
- `verbatimModuleSyntax`: forces `import type`, so type imports are erased predictably.
- `noImplicitOverride`: `override` keyword is required, which catches renamed base methods.

## Adopting strictness on a legacy project
1. Turn on `strict` first and fix errors in one pass, or per directory with project references.
2. Add `noUncheckedIndexedAccess` next.
3. Do not enable everything in a single diff. Keep each change reviewable.
4. Track remaining escapes: `grep -rn "@ts-ignore\|: any\|as any" src` and reduce the count over time.
