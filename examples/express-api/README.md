# Porterman Express API Example

This example mounts a Porterman reference in an Express app and serves a static OpenAPI 3.2.1 document.

## Setup

Use Node.js 24 or later and the pnpm version specified in the workspace root. Run these commands from the workspace root. Build the UI first so the Porterman package can bundle it.

```text
pnpm install
pnpm build:ui
pnpm build:porterman
pnpm --filter @porterman-monorepo/express-api start
```

The application listens on port `3000`, as set in [app.js](./app.js).

- [Porterman reference](http://localhost:3000/docs) opens the API documentation.
- [OpenAPI document](http://localhost:3000/openapi.json) returns the specification as JSON.
- [Example response](http://localhost:3000/) returns a JSON welcome message.

## Use your own specification

Replace [openapi.json](./openapi.json) with the specification you want Porterman to display. In [app.js](./app.js), `generateHtml` points the reference at `/openapi.json`, and `registerRouter` serves the page at `/docs` along with its assets.

The bundled specification describes a sample Blog & Content Management API. To send requests from the reference, run an API that implements those operations and set the specification's `servers` URL to that API.
