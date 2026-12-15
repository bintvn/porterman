import express from 'express';
import { generateHtml } from '@porterman-monorepo/porterman';
import { registerRouter } from '@porterman-monorepo/porterman/express';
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
