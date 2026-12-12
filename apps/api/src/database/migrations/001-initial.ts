import { db } from '../models';
import { definitionsV1 as definitions } from './schema-v1';
export async function up() {
  await db.transaction(async (transaction) => {
    const qi = db.getQueryInterface();
    for (const [name, attrs] of Object.entries(definitions))
      await qi.createTable(name, attrs, { transaction });
    for (const [table, fields, unique] of [
      ['responsaveis', ['utilizador_id', 'crianca_id'], true],
      ['relatorio_avaliacoes', ['relatorio_id', 'avaliacao_id'], true],
      ['avaliacoes', ['crianca_id', 'data'], false],
      ['trabalhos', ['estado', 'lease_ate'], false],
      ['logs', ['data_hora'], false],
    ] as [string, string[], boolean][])
      await qi.addIndex(table, fields, { unique, transaction });
  });
}
export async function down() {
  await db.transaction(async (transaction) => {
    for (const name of Object.keys(definitions).reverse())
      await db.getQueryInterface().dropTable(name, { transaction });
  });
}
