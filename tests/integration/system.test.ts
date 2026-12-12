import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from 'pg';
import supertest from 'supertest';
import { ageMonths, resultSchema } from '../../packages/contracts/src';
import { validateAnswers, protocol, scoreAnswers } from '../../packages/assessment-config/src';
const database = `tea_assist_test_${Date.now()}`;
process.env.DATABASE_URL = `postgres://localhost:5432/${database}`;
process.env.NODE_ENV = 'test';
process.env.DEMO_MODE = 'true';
process.env.AI_MODE = 'demonstracao';
process.env.PROTOCOL_PRESET = 'demonstracao';
process.env.EMAIL_ENABLED = 'false';
let app: any, m: any, db: any, encrypt: any, decrypt: any, runOne: any;
let prof: any, care: any, admin: any;
let child: any, a: any, result: any;
const password = 'Teste-local-seguro-2026';
async function login(email: string) {
  const r = await supertest(app).post('/api/v1/auth/login').send({ email, password });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return r.body.data.token;
}
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
before(async () => {
  const client = new Client({ connectionString: 'postgres://localhost:5432/postgres' });
  await client.connect();
  await client.query(`CREATE DATABASE ${database}`);
  await client.end();
  ({ app } = await import('../../apps/api/src/app'));
  ({ db, models: m } = await import('../../apps/api/src/database/models'));
  ({ encrypt, decrypt } = await import('../../apps/api/src/security/crypto'));
  ({ runOne } = await import('../../apps/api/src/jobs/runner'));
  await (await import('../../apps/api/src/database/migrations/001-initial')).up();
  await (await import('../../apps/api/src/database/migrations/002-inconclusive')).up();
  const bcrypt = await import('bcryptjs');
  for (const role of ['profissional', 'cuidador', 'administrador'])
    await m.utilizadores.create({
      nome: encrypt(`Conta ${role}`),
      email: `${role}@test.local`,
      senha_hash: await bcrypt.hash(password, 10),
      perfil: role,
      estado: 'activo',
      email_verificado: true,
    });
  prof = await login('profissional@test.local');
  care = await login('cuidador@test.local');
  admin = await login('administrador@test.local');
});
after(async () => {
  if (db) await db.close();
  const client = new Client({ connectionString: 'postgres://localhost:5432/postgres' });
  await client.connect();
  await client.query(`DROP DATABASE ${database} WITH (FORCE)`);
  await client.end();
});
test('Idade respeita aniversários e ausência não significa zero', () => {
  assert.equal(ageMonths('2020-10-02', new Date('2025-10-01T12:00:00Z')), 59);
  assert.equal(ageMonths('2020-10-02', new Date('2025-10-02T12:00:00Z')), 60);
  assert.equal(ageMonths('2015-10-02', new Date('2026-10-02T12:00:00Z')), 132);
  assert(validateAnswers({}).length > 0);
  assert(
    !validateAnswers(
      { A1: 0 },
      protocol.questions.filter((q) => q.id === 'A1'),
    ).length,
  );
  assert.equal(scoreAnswers({ A1: 0 }).A.respondidos, 1);
  assert.equal(scoreAnswers({ A1: null }).A.respondidos, 0);
});
test('Criação, cifragem e segregação de acesso', async () => {
  const r = await supertest(app).post('/api/v1/criancas').set(auth(prof)).send({
    nome: 'Criança Teste Protegida',
    data_nascimento: '2019-05-15',
    sexo: 'feminino',
    escola: 'Escola Teste',
    classe: '1.ª classe',
    contexto_familiar: 'Contexto confidencial',
    historial_clinico: 'Narrativa privada',
    representante: 'Representante fictício',
    representacao: 'Autorização fictícia documentada',
    consentimento: true,
  });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  child = r.body.data;
  const record = await m.criancas.findByPk(child.id);
  assert(!JSON.stringify(record).includes('Protegida'));
  assert.equal(decrypt(record.dados).nome, child.nome);
  assert.equal(
    (await supertest(app).get(`/api/v1/criancas/${child.id}`).set(auth(care))).status,
    404,
  );
  assert.equal(
    (await supertest(app).get(`/api/v1/criancas/${child.id}`).set(auth(admin))).status,
    404,
  );
  const search = await supertest(app)
    .post('/api/v1/criancas/pesquisa')
    .set(auth(care))
    .send({ query: 'Protegida' });
  assert.equal(search.body.meta.total, 0);
});
test('Rascunho tem revisão optimista e exige completude', async () => {
  const r = await supertest(app)
    .post('/api/v1/avaliacoes')
    .set(auth(prof))
    .send({ crianca_id: child.id });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  a = r.body.data;
  const body = { respostas: { A1: 0 }, observacoes: 'Teste de rascunho', revisao: 0 };
  const saved = await supertest(app).patch(`/api/v1/avaliacoes/${a.id}`).set(auth(prof)).send(body);
  assert.equal(saved.status, 200);
  assert.equal(saved.body.data.revisao, 1);
  const duplicate = await supertest(app)
    .patch(`/api/v1/avaliacoes/${a.id}`)
    .set(auth(prof))
    .send(body);
  assert.equal(
    duplicate.status,
    409,
    JSON.stringify({ response: duplicate.body, db: (await m.avaliacoes.findByPk(a.id)).revisao }),
  );
  assert.equal(
    (
      await supertest(app)
        .post(`/api/v1/avaliacoes/${a.id}/analisar`)
        .set(auth(prof))
        .set('Idempotency-Key', 'request-test-01')
        .send({})
    ).status,
    422,
  );
  assert.equal(
    (await supertest(app).get(`/api/v1/avaliacoes/${a.id}`).set(auth(care))).status,
    404,
  );
});
test('Submissão idempotente, resultado fictício explícito e revisão profissional', async () => {
  const answers = Object.fromEntries(
    protocol.questions.map((q) => [
      q.id,
      q.type === 'frequency' ? 2 : 'options' in q ? q.options![0].value : 'sim',
    ]),
  );
  const saved = await supertest(app)
    .patch(`/api/v1/avaliacoes/${a.id}`)
    .set(auth(prof))
    .send({ respostas: answers, observacoes: 'Caso fictício', revisao: 1 });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const r1 = await supertest(app)
    .post(`/api/v1/avaliacoes/${a.id}/analisar`)
    .set(auth(prof))
    .set('Idempotency-Key', 'request-test-02')
    .send({});
  const r2 = await supertest(app)
    .post(`/api/v1/avaliacoes/${a.id}/analisar`)
    .set(auth(prof))
    .set('Idempotency-Key', 'request-test-02')
    .send({});
  assert.equal(r1.status, 202);
  assert.equal(r1.body.data.id, r2.body.data.id);
  assert.equal(await m.trabalhos.count(), 1);
  await runOne();
  const fetched = await supertest(app).get(`/api/v1/avaliacoes/${a.id}/resultado`).set(auth(prof));
  assert.equal(fetched.status, 200);
  result = fetched.body.data;
  assert.equal(result.demo, true);
  assert.match(result.aviso, /DEMONSTRAÇÃO/);
  const review = await supertest(app)
    .post(`/api/v1/resultados/${result.id}/revisoes`)
    .set(auth(prof))
    .send({
      concordancia: false,
      observacao: 'Discordância de teste, sem conclusão clínica.',
      comparacao_ia: 'Comparação fictícia.',
      comparacao_sistema: 'Critérios incompletos.',
      avaliacao_propria: 'Observação fictícia independente.',
      plano_acompanhamento: 'Recolher informação escolar.',
    });
  assert.equal(review.status, 201);
  const savedReviews = await supertest(app)
    .get(`/api/v1/resultados/${result.id}/revisoes`)
    .set(auth(prof));
  assert.equal(savedReviews.body.data[0].avaliacao_propria, 'Observação fictícia independente.');
  assert.equal(savedReviews.body.data[0].comparacao_ia, 'Comparação fictícia.');
  assert.equal(savedReviews.body.data[0].plano_acompanhamento, 'Recolher informação escolar.');
  assert.equal(
    (
      await supertest(app)
        .post(`/api/v1/resultados/${result.id}/revisoes`)
        .set(auth(care))
        .send({ concordancia: true, observacao: '' })
    ).status,
    403,
  );
  assert.equal(
    (
      await supertest(app)
        .patch(`/api/v1/avaliacoes/${a.id}`)
        .set(auth(prof))
        .send({ respostas: answers, observacoes: 'Outra', revisao: 2 })
    ).status,
    409,
  );
});
test('PDF privado reflecte snapshot e download é protegido', async () => {
  const r = await supertest(app)
    .post('/api/v1/relatorios')
    .set(auth(prof))
    .send({ crianca_id: child.id, avaliacao_ids: [a.id], finalidade: 'clinico' });
  assert.equal(r.status, 202, JSON.stringify(r.body));
  await runOne();
  const pdf = await supertest(app).get(`/api/v1/relatorios/${r.body.data.id}/pdf`).set(auth(prof));
  assert.equal(pdf.status, 200, JSON.stringify(pdf.body));
  assert.equal(pdf.headers['content-type'], 'application/pdf');
  assert(Buffer.isBuffer(pdf.body));
  assert.equal(pdf.body.subarray(0, 4).toString(), '%PDF');
  assert.equal(
    (await supertest(app).get(`/api/v1/relatorios/${r.body.data.id}/pdf`).set(auth(care))).status,
    404,
  );
  const report = await m.relatorios.findByPk(r.body.data.id);
  const { readFile, unlink } = await import('node:fs/promises');
  const disk = await readFile(report.ficheiro_pdf, 'utf8');
  assert(!disk.startsWith('%PDF'));
  await unlink(report.ficheiro_pdf);
});
test('Consentimento revogado impede nova avaliação e mantém gestão mínima', async () => {
  const list = await supertest(app)
    .get(`/api/v1/criancas/${child.id}/consentimentos`)
    .set(auth(prof));
  const r = await supertest(app)
    .post(`/api/v1/consentimentos/${list.body.data[0].id}/revogar`)
    .set(auth(prof))
    .send({});
  assert.equal(r.status, 200);
  assert.equal(
    (await supertest(app).post('/api/v1/avaliacoes').set(auth(prof)).send({ crianca_id: child.id }))
      .status,
    422,
  );
  const owner = await m.utilizadores.findOne({ where: { email: 'profissional@test.local' } });
  assert.equal(
    (
      await supertest(app)
        .delete(`/api/v1/criancas/${child.id}/responsaveis/${owner.id}`)
        .set(auth(prof))
        .set('Content-Type', 'application/json')
    ).status,
    409,
  );
});
test('Origem, enums inválidos e permissões administrativas', async () => {
  assert.equal(
    (
      await supertest(app)
        .post('/api/v1/auth/refresh')
        .set('Origin', 'https://outro.example')
        .send({})
    ).status,
    403,
  );
  assert.equal(
    (await supertest(app).get('/api/v1/admin/utilizadores').set(auth(care))).status,
    403,
  );
  assert.equal(
    (await supertest(app).get('/api/v1/admin/utilizadores').set(auth(admin))).status,
    200,
  );
  assert.equal(resultSchema.safeParse({ classificacao: 'certeza' }).success, false);
});
test('JWT revogado deixa de dar acesso', async () => {
  const login = await supertest(app)
    .post('/api/v1/auth/login')
    .send({ email: 'cuidador@test.local', password });
  const cookie = login.headers['set-cookie'];
  await supertest(app).post('/api/v1/auth/logout').set('Cookie', cookie).send({});
  assert.equal(
    (await supertest(app).get('/api/v1/me').set(auth(login.body.data.token))).status,
    401,
  );
});

test('Funções de email estão suspensas sem gerar tokens ou convites', async () => {
  const before = await m.tokens_conta.count();
  for (const route of ['registo', 'recuperacao', 'redefinicao', 'verificacao'])
    assert.equal(
      (await supertest(app).post(`/api/v1/auth/${route}`).send({ email: 'ficticio@test.local' }))
        .status,
      503,
    );
  assert.equal(await m.tokens_conta.count(), before);
  assert.equal(
    (await supertest(app).post(`/api/v1/criancas/${child.id}/convites`).set(auth(prof)).send({}))
      .status,
    503,
  );
  assert.equal(
    (await supertest(app).post('/api/v1/convites/aceitar').set(auth(care)).send({})).status,
    503,
  );
  const flags = await supertest(app).get('/api/v1/config/public');
  assert.equal(flags.body.data.emailEnabled, false);
});
