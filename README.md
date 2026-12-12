# Ripple API Playground

An npm workspaces monorepo for a small TypeScript client and a static, browser-based API playground. The example data is local.

## Quick start

Use Node.js 24 and npm. Run these commands at the repository root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Use Ctrl + Enter or ⌘ + Enter to run a batch. Select a block to run it independently.

| Workspace | Purpose |
| --- | --- |
| [packages/client](packages/client/src/index.ts) | Dependency-free typed API with synchronous results and promises |
| [apps/playground](apps/playground/src/main.js) | Native browser UI, editable examples and ordered JSON or table results |

## Build and verify

```sh
npm test
npm run build
npm run preview
```

The build emits the ESM library and declarations in `packages/client/dist` and the static site in `apps/playground/dist`. Deploy the contents of the latter to any static HTTP host. Assets use relative paths. Browser-side TypeScript, Prism and Inter load from jsDelivr. Local TypeScript and Vite are development tools.

## Run a query

```ts
const id: number = 1042
Ripple.getCustomer(id)
Ripple.getOrders(id, { limit: 4 })
```

The first expression returns an object. The second returns a promise for an array. Each top-level expression produces its own result set in source order. A failed expression leaves later expressions runnable. An uncaught setup error ends the batch. Declarations and undefined values have no output. To inspect a variable, put its name on a line by itself.

## Replace the sample API

1. Edit the named exports in [the client](packages/client/src/index.ts). The playground imports the same TypeScript file through the workspace package's source export. Vite includes it as text so the isolated worker can expose the exports as `Ripple`.
2. Update [examples and API documentation](apps/playground/src/examples.js) and the corresponding tests.
3. Run the build and tests. A separate ESM consumer can use `import * as Ripple from '@ripple/client'` after building the library.

The [runner](apps/playground/src/runner.js) transpiles queries without semantic type checking. The demo supports a single self-contained client file. Its sandbox has no DOM or network access. Each run gets a fresh worker and a 15-second timeout. Results are limited to two million serialized characters. Tables show up to 500 rows and 100 columns. Switch to JSON for the full returned data within the result limit.

Edits stay in memory until reload. Shared URLs include the edited query, so keep credentials and private data out of the editor.
