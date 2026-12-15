# Porterman

**Serve an interactive OpenAPI reference from your app.**

Point Porterman at your OpenAPI JSON endpoint and mount the reference in
Express or Minahasa.js. Developers can search operations, explore schemas, and
try requests from the same page.

`OpenAPI JSON → Porterman → Interactive API reference`

## Quickstart

Use Node.js 24 or later and pnpm 12.29.0. From the repository root, build the
UI first so the Porterman package can bundle it, then start the Express demo.

```sh
pnpm install
pnpm build:ui
pnpm build:porterman
pnpm --filter @porterman-monorepo/express-api start
```

**[Open API reference](http://localhost:3000/docs)** · [View OpenAPI JSON](http://localhost:3000/openapi.json)

The [Express demo](./examples/express-api/README.md) shows how Porterman renders
a static specification. The [Minahasa.js demo](./examples/consumer-api/README.md)
generates its specification from a running API with operations you can try.

## Explore the workspace

| Workspace                                                    | What you'll find                                                                         |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| [`apps/porterman`](./apps/porterman/README.md)               | The Porterman package, with Express and Minahasa.js adapters.                            |
| [`apps/ui`](./apps/ui/README.md)                             | The interactive reference built with React and Vite.                                     |
| [`examples/express-api`](./examples/express-api/README.md)   | An Express app that serves Porterman and a static OpenAPI document.                      |
| [`examples/consumer-api`](./examples/consumer-api/README.md) | A Minahasa.js API with generated OpenAPI, authentication, a product catalog, and orders. |

## Develop locally

Start Vite from the repository root to work on the reference UI.

```sh
pnpm --filter @porterman-monorepo/ui dev
```

To develop against the sample API, follow the [Minahasa.js demo setup](./examples/consumer-api/README.md)
to configure `API_DATA_DIR` and run the API on port `3001`, which the Vite
proxy uses. For integration code, see the [Porterman package guide](./apps/porterman/README.md).
