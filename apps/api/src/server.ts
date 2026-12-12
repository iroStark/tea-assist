import { app } from './app';
import { config } from './config/index';
import { db } from './database/models';
await db.authenticate();
const server = app.listen(config.PORT, config.production ? '0.0.0.0' : '127.0.0.1', () =>
  console.log(`TEA ASSIST API: http://127.0.0.1:${config.PORT}`),
);
process.on('SIGTERM', () =>
  server.close(() => {
    void db.close();
  }),
);
