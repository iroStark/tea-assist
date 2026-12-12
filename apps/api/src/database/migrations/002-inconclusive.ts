import { db } from '../models';
export async function up() {
  await db.query(
    `ALTER TYPE "enum_resultados_classificacao" ADD VALUE IF NOT EXISTS 'inconclusivo'`,
  );
}
export async function down() {
  throw new Error('Migração aditiva: conservar a categoria inconclusiva e os dados históricos.');
}
