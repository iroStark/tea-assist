import { Umzug, SequelizeStorage } from 'umzug';
import { db } from './models';
import { up as up002, down as down002 } from './migrations/002-inconclusive';
import { up, down } from './migrations/001-initial';
export const migrator = new Umzug({
  migrations: [
    { name: '001-initial', up, down },
    { name: '002-inconclusive', up: up002, down: down002 },
  ],
  storage: new SequelizeStorage({ sequelize: db }),
  logger: console,
});
await db.authenticate();
await migrator.up();
await db.close();
