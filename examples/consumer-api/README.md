# Porterman API Consumer Example

This example serves a Minahasa.js API and its Porterman reference. The API includes JWT authentication, a product catalog, orders, and event delivery.

## Setup

Use Node.js 24 or later and the workspace's pnpm version. Run the following commands from the workspace root. Build the UI first so the Porterman package can bundle it.

```powershell
pnpm install
pnpm build:ui
pnpm build:porterman
```

For a fresh local dataset, create an empty directory and set `API_DATA_DIR` before starting the server. Run the server from the same terminal so it inherits the variable.

### macOS (zsh)

```zsh
export API_DATA_DIR="$(mktemp -d "${TMPDIR:-/tmp}/porterman-consumer.XXXXXX")"
```

### Linux (Bash)

```bash
export API_DATA_DIR="$(mktemp -d "${TMPDIR:-/tmp}/porterman-consumer.XXXXXX")"
```

### Windows (PowerShell)

```powershell
$dataPath = Join-Path ([System.IO.Path]::GetTempPath()) "porterman-consumer-$([guid]::NewGuid())"
$env:API_DATA_DIR = (New-Item -ItemType Directory -Path $dataPath -ErrorAction Stop).FullName
```

## Run the API

Start the development server with Minahasa's CLI.

```powershell
pnpm --filter @porterman-monorepo/consumer-api dev
```

To run the compiled server, build the consumer and then start it.

```powershell
pnpm --filter @porterman-monorepo/consumer-api build
pnpm --filter @porterman-monorepo/consumer-api start
```

The server defaults to `127.0.0.1:3000`. Open the [Porterman reference](http://127.0.0.1:3000/docs) or the [OpenAPI document](http://127.0.0.1:3000/v1/openapi.json).

To try `QUERY /v1/products/search` through the **Local Runner**, set the listener origin before starting the example. Open the reference at that exact origin and choose **Local Runner** in the API Client.

```powershell
$env:PORTERMAN_LOCAL_RUNNER_ORIGIN = 'http://127.0.0.1:3000'
pnpm --filter @porterman-monorepo/consumer-api dev
```

Use the corresponding origin when overriding the listener port.

Use `--host` and `--port` on `dev` or `start` to override the listener. When using the Porterman Vite development server, run the consumer on port 3001 so the Vite proxy can serve the document at `/api-tester/v1/openapi.json`.

```powershell
pnpm --filter @porterman-monorepo/consumer-api dev --port 3001
```

Generate the OpenAPI document from the CLI with:

```powershell
pnpm --filter @porterman-monorepo/consumer-api generate:openapi
```

## Local data and delivery

- `API_DATA_DIR` selects the directory for the SQLite database and RSA private key. The API initializes an empty directory with demo accounts and an initial catalog. To reuse data, point it to a directory containing both `api.sqlite` and `private.pem`.
- With `API_DATA_DIR` unset, the API uses `examples/consumer-api/data`. If that directory does not exist, startup tries to copy both files from `examples/api-consumer-old/data`. Use a separate directory through `API_DATA_DIR` if the legacy data is unavailable.
- `API_DELIVERY_TARGETS` accepts a comma-separated list of allowed webhook and callback receiver URLs. Use HTTPS for receivers or HTTP with the loopback addresses `127.0.0.1` and `[::1]`.
