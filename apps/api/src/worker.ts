import { db } from './database/models';
import { runOne } from './jobs/runner';
await db.authenticate();
let stopping = false;
process.on('SIGTERM', () => {
  stopping = true;
});
process.on('SIGINT', () => {
  stopping = true;
});
console.log('TEA ASSIST worker iniciado.');
while (!stopping) {
  try {
    if (!(await runOne())) await new Promise((r) => setTimeout(r, 1000));
  } catch {
    console.error('Worker: falha de ligação, a tentar novamente.');
    await new Promise((r) => setTimeout(r, 3000));
  }
}
await db.close();
