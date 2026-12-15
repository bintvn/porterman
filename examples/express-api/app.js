import express from 'express';
import { generateHtml } from '@porterman-monorepo/porterman';
import { registerRouter } from '@porterman-monorepo/porterman/express';
import { join } from 'node:path';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = '127.0.0.1';
const runnerOrigin = process.env.PORTERMAN_LOCAL_RUNNER_ORIGIN ?? `http://${HOST}:${PORT}`;

const createApp = async () => {
  const app = express();
  const html = await generateHtml({
    openapiSpecUrl: '/openapi.json',
  });

  app.use(
    registerRouter({
      html,
      path: '/docs',
      localRunner: { origin: runnerOrigin },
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

    app.listen(PORT, HOST, (error) => {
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
