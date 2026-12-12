import bcrypt from 'bcryptjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { db, models as m } from './models';
import { config } from '../config/index';
import { encrypt, secret } from '../security/crypto';
import { protocol, scoreAnswers } from '../../../../packages/assessment-config/src';
import { demoResult } from '../integrations/ai';
import { ageMonths } from '../../../../packages/contracts/src';
if (!config.demo) throw new Error('Os dados fictícios só podem ser criados em modo demonstração.');
const password = secret().slice(0, 20);
const users: any = {};
for (const [role, name] of [
  ['profissional', 'Dra. Ana Manuel'],
  ['cuidador', 'Joana Mateus'],
  ['administrador', 'Administração TEA ASSIST'],
]) {
  const [u] = await m.utilizadores.findOrCreate({
    where: { email: `${role}@demo.tea-assist.local` },
    defaults: {
      nome: encrypt(name),
      senha_hash: await bcrypt.hash(password, 12),
      perfil: role,
      estado: 'activo',
      email_verificado: true,
    },
  });
  users[role] = u;
}
if ((await m.criancas.count()) === 0) {
  const names = [
    'Mateus Fernandes',
    'Sofia Alberto',
    'Daniel Costa',
    'Lúcia Paulo',
    'Gabriel Santos',
    'Alice Manuel',
  ];
  for (let i = 0; i < names.length; i++) {
    const birth = new Date();
    birth.setUTCFullYear(birth.getUTCFullYear() - 6 - (i % 4));
    birth.setUTCMonth(Math.max(0, birth.getUTCMonth() - 2));
    const data = {
      nome: names[i] + ' (fictício)',
      data_nascimento: birth.toISOString().slice(0, 10),
      sexo: i % 2 ? 'feminino' : 'masculino',
      escola: 'Escola de demonstração',
      classe: `${(i % 4) + 1}.ª classe`,
      contexto_familiar: 'Registo fictício criado para demonstração.',
      historial_clinico: 'Sem dados clínicos reais.',
    };
    const c = await m.criancas.create({ codigo: `TA-2026-00${i + 1}`, dados: encrypt(data) });
    await m.responsaveis.create({
      utilizador_id: users.profissional.id,
      crianca_id: c.id,
      tipo_relacao: 'Profissional responsável',
      gerir: true,
      exportar: true,
    });
    if (i === 0)
      await m.responsaveis.create({
        utilizador_id: users.cuidador.id,
        crianca_id: c.id,
        tipo_relacao: 'Representante legal',
        gerir: true,
        exportar: true,
      });
    await m.consentimentos.create({
      crianca_id: c.id,
      utilizador_id: users.profissional.id,
      dados: encrypt({
        representante: 'Representante fictício',
        representacao: 'Demonstração com dados fictícios',
      }),
      versao: 'consentimento-1',
    });
    const answers = Object.fromEntries(
      protocol.questions.map((q) => [
        q.id,
        q.type === 'frequency' ? i % 4 : 'options' in q ? q.options![0].value : 'sim',
      ]),
    );
    const date = new Date();
    date.setDate(date.getDate() - i * 12);
    const a = await m.avaliacoes.create({
      crianca_id: c.id,
      avaliador_id: users.profissional.id,
      data: date,
      estado: i === 4 ? 'rascunho' : 'concluida',
      respostas: encrypt(i === 4 ? {} : answers),
      observacoes: encrypt('Caso fictício para demonstração do sistema.'),
      pontuacoes: scoreAnswers(i === 4 ? {} : answers),
      contexto_snapshot: encrypt(data),
      idade_meses: ageMonths(data.data_nascimento, date),
      versao_questionario: protocol.version,
      versao_regras: protocol.version,
    });
    if (i !== 4) {
      const r = demoResult(
        ['leve', 'sem_indicios', 'moderado', 'leve', 'severo', 'moderado'][i] as any,
      );
      await m.resultados.create({
        avaliacao_id: a.id,
        classificacao: r.classificacao,
        confianca: r.confianca,
        dados: encrypt(r),
        modelo_ia: 'demonstracao-fixa-v1',
        fornecedor: 'demonstracao',
        versao_prompt: 'apendice-a-v1',
        demo: true,
      });
    }
  }
  await mkdir('.var', { recursive: true });
  await writeFile(
    '.var/demo-access.txt',
    `Contas fictícias de demonstração. Também acessíveis pelo botão no ecrã de entrada.\nPalavra-passe inicial: ${password}\nprofissional@demo.tea-assist.local\ncuidador@demo.tea-assist.local\nadministrador@demo.tea-assist.local\n`,
    { mode: 0o600 },
  );
}
console.log('Dados fictícios preparados. Utilize Entrar na demonstração.');
await db.close();
