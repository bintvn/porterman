<h1 align="center">🧭 Porterman</h1>

<p align="center"><strong>Serve an interactive OpenAPI reference from your app.</strong></p>

<p align="center">
  <a href="https://www.npmjs.com/package/porterman"><img src="https://img.shields.io/npm/v/porterman.svg?style=flat-square" alt="porterman on npmjs.com"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square" alt="MIT license"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-7.0+-3178C6.svg?style=flat-square" alt="TypeScript types included"></a>
</p>

<p align="center">
  🐙 <a href="https://github.com/bintvn/porterman">GitHub</a>
</p>

Porterman serves a documentation page and its assets from your Minahasa.js or Express app. Point it at an OpenAPI JSON endpoint so developers can browse the API and try requests from the reference.

## 📦 Install

The new `porterman` release is pending. Once it is available, add it to your app.

```sh
npm install porterman
```

## 🔌 Quickstart

### [Minahasa.js](https://minahasajs.bintvn.com)

In your virtual host module, enable the OpenAPI JSON endpoint and mount Porterman on the same host.

```ts
import { VirtualHost } from 'minahasa';
import { generateHtml } from 'porterman';
import { registerRouter } from 'porterman/minahasa';

const openapiSpecUrl = '/v1/openapi.json';

export const localhost = new VirtualHost({
  default: true,
  openapi: {
    enabled: true,
    endpoint: openapiSpecUrl,
    info: { title: 'Example API', version: '1.0.0' },
  },
});

const html = await generateHtml({ openapiSpecUrl });

localhost.use(registerRouter({ path: '/docs', html }));

export { localhost };
```

Use this host in your Minahasa entry point and keep your documented API routes registered on it. Start your app and open `/docs`. [Full Minahasa.js example](https://github.com/bintvn/porterman/blob/HEAD/examples/consumer-api/src/vhost.ts)

### [Express](https://expressjs.com)

In an Express app that uses ES modules, place `openapi.json` next to your entry file and serve it at `/openapi.json`.

```js
import express from 'express';
import { generateHtml } from 'porterman';
import { registerRouter } from 'porterman/express';
import { join } from 'node:path';

const PORT = 3000;

const createApp = async () => {
  const app = express();
  const html = await generateHtml({
    openapiSpecUrl: '/openapi.json',
  });

  app.use(
    registerRouter({
      html,
      path: '/docs',
    }),
  );

  app.get('/', (request, response) => {
    response.json({
      success: true,
      message: 'Welcome to Express App!',
    });
  });

  app.get('/openapi.json', (req, res) => {
    const filePath = join(import.meta.dirname, 'openapi.json');
    res.sendFile(filePath);
  });

  return app;
};

(async () => {
  try {
    const app = await createApp();

    app.listen(PORT, (error) => {
      if (error) {
        console.error(error);

        return;
      }

      console.log('Express app running on port', PORT);
    });
  } catch (error) {
    console.error(error);
  }
})();
```

Start the app and open [localhost:3000/docs](http://localhost:3000/docs). [Full Express example](https://github.com/bintvn/porterman/blob/HEAD/examples/express-api/app.js)

## ⚙️ Configure the reference

- Set `openapiSpecUrl` to the URL the browser should fetch. Use a root-relative URL such as `/openapi.json` when your app serves both the JSON and the reference.
- Set `path` to the page URL you want to serve, such as `/docs` or `/reference`. Open that exact path without a trailing slash.
- If the page opens without API operations, check that the browser can reach the OpenAPI URL and that the response contains your API description.
- If startup reports `UI HTML is not found`, check that your Porterman installation includes the bundled UI and that you start the server from the application directory.

### Local Runner

Enable the Local Runner in either adapter by passing the loopback origin that serves both the reference and the API.

```js
registerRouter({
  path: '/docs',
  html,
  localRunner: { origin: 'http://127.0.0.1:3000' },
});
```

Open `http://127.0.0.1:3000/docs` and select **Local Runner** in the API Client. You can also use `localhost` when it connects to the same loopback address, port, and protocol. Use a relative OpenAPI server URL such as `/` when the spec is served from the same origin. The runner forwards requests to the configured origin and is disabled when `localRunner` is omitted. In Express, register Porterman before any middleware that parses the request body.
