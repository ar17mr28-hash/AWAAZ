import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { createApp } from './app.js';

const app = createApp();

app.listen(env.PORT, () => {
  logger.info(`AWAAZ backend server listening on http://localhost:${env.PORT}`, {
    env: env.NODE_ENV,
  });
});
