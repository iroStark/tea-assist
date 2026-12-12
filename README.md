# TEA ASSIST

Aplicação web de apoio ao diagnóstico e prognóstico infantil, desenvolvida a partir da monografia de Dina Lidoki. React, Express, PostgreSQL, Sequelize e Hugeicons; interface adaptada a computador, telefone e tablet.

## Executar localmente

Pré-requisitos: Node.js 24, npm, PostgreSQL 16 e comandos `createdb`, `pg_dump` e `pg_restore` disponíveis.

```sh
npm ci
npx playwright install chromium
npm run setup
npm run dev
```

Abrir [TEA ASSIST local](http://localhost:5173). O botão **Entrar na demonstração** permite escolher profissional, cuidador ou administrador. A demonstração usa dados fictícios e resultados fixos identificados; não chama fornecedores externos. O cuidador vê apenas a criança que lhe está vinculada. O administrador não recebe acesso clínico global.

`npm run setup` cria `.env` com segredos aleatórios, a base local `tea_assist`, migrações e dados fictícios. Não substitui `.env` existente. A palavra-passe inicial das contas fictícias é guardada em `.var/demo-access.txt`, fora do controlo de versões. O host do navegador deve corresponder a `APP_ORIGIN`: por defeito, `http://localhost:5173`.

Para base remota, configure `.env` manualmente e execute `npm run db:migrate` e `npm run db:seed` apenas em modo demonstração. A migração não é executada implicitamente ao iniciar o servidor.

## Funcionalidades implementadas

- Contas, login, JWT, rotação de refresh token, sessões, recuperação e verificação de email.
- Quatro perfis, autorização por criança, consentimentos e convites de acesso.
- Cadastro, pesquisa, contexto escolar/familiar e historial protegido por cifragem.
- Avaliação em oito etapas, escala 0–4, rascunhos e controlo de edição concorrente.
- Fila persistente, exemplo de demonstração e adaptadores OpenAI/Claude protegidos por configuração de protocolo.
- Resultado com justificação A–D, prognóstico, recomendações e revisões profissionais.
- Histórico, pontuações descritivas, gráficos, relatórios PDF cifrados e download autenticado.
- Painel, administração, auditoria, feedback e pedidos sobre dados.
- Biblioteca visual em `/design` durante desenvolvimento; comboboxes pesquisáveis e tabelas/cartões reutilizados.

## Comandos

| Comando | Acção |
|---|---|
| `npm run dev` | Interface, API e worker |
| `npm run dev:web` | Interface em 5173 |
| `npm run dev:api` | API em 4310 |
| `npm run worker` | Trabalhos de análise e PDF |
| `npm run db:migrate` | Migrações versionadas |
| `npm run db:seed` | Dados fictícios em modo demonstração |
| `npm run typecheck` | Verificação TypeScript |
| `npm test` | Integração em base temporária isolada |
| `npm run test:e2e` | Jornadas no navegador, com aplicação e worker locais activos |
| `npm run build` | Interface e servidor compilados |
| `npm start` | Servidor compilado, incluindo interface estática |
| `node dist/api/worker.js` | Worker compilado |
| `npm run format` | Formatar código |
| `npm run admin:create` | Criar administrador através de variáveis de ambiente |
| `npm run backup` | Backup cifrado com BACKUP_PASSWORD |
| `npm run restore -- ficheiro.enc` | Restauro em base isolada |

## Actualização — 2 de Outubro de 2026

OpenRouter preparado: preencher `OPENROUTER_API_KEY` no `.env` e reiniciar API/worker para análise académica local. Sem chave, continua o exemplo identificado. Email temporariamente suspenso. Ver [configuração OpenRouter](docs/operacao/OPENROUTER.md) e [regras e texto para a monografia](docs/monografia/REGRAS-FUNDAMENTADAS.md).

## Situação operacional

A aplicação local serve para demonstração e verificação técnica. A análise académica local usa o protocolo referenciado e credenciais OpenRouter. A utilização clínica em produção continua a exigir um protocolo revisto em `PROTOCOL_PATH`. O questionário demonstrativo não é um instrumento clínico validado. A revisão de protocolo, o estudo com participantes, a configuração institucional de privacidade, as credenciais e a publicação externa não são substituídos pelos testes automatizados.

O email está suspenso por `EMAIL_ENABLED=false`. Se for reactivado em desenvolvimento sem SMTP, as mensagens ficam em `.var/outbox`. Nenhuma mensagem é enviada a terceiros nesse modo. Em produção, SMTP é necessário para o fluxo de conta.

As alterações de formulário ainda não sincronizadas ficam apenas na memória da janela; fechar o navegador pode perdê-las. Não existe cache clínica persistente no navegador.

## Documentação

- [Plano e requisitos](PLANO_DO_SISTEMA.md)
- [Estado da implementação](docs/validacao/IMPLEMENTACAO.md)
- [Operação e publicação](docs/operacao/EXECUTAR-E-PUBLICAR.md)
- [Decisões concretizadas](docs/decisoes/001-IMPLEMENTACAO.md)
- [Sistema visual](docs/01-SISTEMA-VISUAL.md)

- [Manual do utilizador](docs/operacao/MANUAL-DO-UTILIZADOR.md)
- [Protocolo e estudo pendentes](docs/validacao/PROTOCOLO-E-ESTUDO.md)
- [Inventário REST](docs/api/openapi.yaml)

## Licença

Código aberto sob a [licença MIT](LICENSE). Baseado na monografia de Dina Lidoki, que não faz parte deste repositório.

Este software é um projecto académico, não é um dispositivo médico e não substitui a avaliação por profissionais de saúde.
