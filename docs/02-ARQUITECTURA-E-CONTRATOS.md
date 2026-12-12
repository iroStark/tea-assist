# Arquitectura e contratos do TEA ASSIST

## Arquitectura adoptada

Monólito modular: uma aplicação React, uma API Express e PostgreSQL acedido por Sequelize. Um processo worker do mesmo projecto executa análises e PDFs demorados. Esta divisão permite responder rapidamente ao utilizador e retomar trabalhos depois de falhas, sem introduzir vários serviços independentes.

```mermaid
flowchart LR
  UI[React no navegador] -->|HTTPS e sessão| API[Express API REST]
  API -->|Sequelize| DB[(PostgreSQL)]
  API --> Q[Trabalhos persistidos em PostgreSQL]
  Q --> W[Worker de IA e PDF]
  W --> P[Preparação e pseudonimização]
  P --> IA[OpenAI ou Claude]
  IA --> V[Validação estrutural e de regras]
  V --> DB
  W --> S[Armazenamento privado de PDFs]
  API --> S
```

### Tecnologias e decisões

| Camada | Decisão | Origem |
|---|---|---|
| Interface | React + TypeScript, Vite e React Router | React: monografia; restantes: implementação |
| Estilos | CSS com tokens e módulos; componentes próprios | Pedido do utilizador |
| Ícones | Hugeicons React e pacote gratuito | Pedido do utilizador |
| Formulários | React Hook Form e schemas Zod partilhados | Implementação |
| Dados remotos | TanStack Query, sem cache persistente de dados clínicos no navegador | Implementação |
| API | Node.js + Express + TypeScript | Monografia e implementação |
| Persistência | PostgreSQL + Sequelize, migrações versionadas | Monografia |
| Sessões | JWT, bcrypt e revogação de sessões | Monografia e implementação |
| IA | Adaptadores para OpenAI e Anthropic Claude | Monografia |
| Trabalho demorado | Fila em PostgreSQL, com leases, tentativas e idempotência | Implementação |
| PDF | HTML de impressão controlado, renderizado no servidor com Playwright | Implementação do RF07 |
| Verificação | Testes unitários, API, navegador e acessibilidade | Implementação |

Na fase de estrutura, verificar versões estáveis compatíveis com a versão LTS de Node seleccionada e fixar dependências no lockfile. Estes nomes definem escolhas de projecto; não pressupõem que versões não verificadas já tenham sido instaladas. Bibliotecas auxiliares não mudam a arquitectura declarada na monografia.

## Estrutura a criar antes dos módulos

```text
tea-assist/
  apps/
    web/
      src/
        app/                 # arranque, providers, router e sessão
        layouts/             # modelos de página
        features/            # módulos de negócio
          auth/
          children/
          assessments/
          results/
          reviews/
          reports/
          dashboard/
          administration/
        lib/                 # cliente HTTP, datas e conectividade
        styles/              # aplicação dos tokens
      public/                # apenas recursos públicos
    api/
      src/
        config/
        middleware/          # sessão, acesso, validação, erros, limites
        modules/             # controller, service, repository, policy
        integrations/        # fornecedores IA, email e armazenamento
        jobs/                # produtores e handlers
        security/            # cifragem, pseudonimização e auditoria
        database/
          models/
          migrations/
          seeders/
        server.ts
        worker.ts
  packages/
    ui/                      # componentes, tokens e catálogo visual
    contracts/               # schemas, DTOs, enums e erros públicos
    assessment-config/       # versões de questionário e regras
    tooling/                 # configuração partilhada de qualidade
  tests/
    integration/
    e2e/
    fixtures/                # dados fictícios identificados
  docs/
  infra/                     # ambientes, base de dados e alojamento
  scripts/                   # instalação, verificação e recuperação
  .env.example               # nomes e exemplos sem segredos
```

`features` só importa componentes públicos de `ui` e contratos públicos. O frontend não importa modelos Sequelize, segredos ou código de fornecedores. Controllers recebem pedidos; services aplicam regras e transacções; repositories consultam a base de dados; policies verificam a autorização. Nenhuma regra de acesso depende exclusivamente de esconder botões.

## Convenções

- Código e componentes em inglês; tabelas, campos públicos e interface alinhados com a terminologia portuguesa documentada.
- UUID como identificador; código legível da criança separado do UUID.
- Datas de nascimento em tipo DATE; instantes em UTC e apresentação em Africa/Luanda.
- Idade calculada na data da avaliação e guardada no respectivo snapshot.
- Interpretação proposta de 5–10 anos: a partir do quinto aniversário e antes do décimo primeiro, a confirmar no protocolo. Crianças fora do intervalo conservam o histórico, mas não iniciam nova análise nesta versão.
- Não aceitar data futura, enum desconhecido, campo extra não permitido ou tamanho ilimitado.
- Logs operacionais contêm IDs, códigos e duração; não incluem nomes, respostas clínicas, prompts ou tokens de sessão.

## Modelo de dados

Preservar as oito tabelas da Tabela 2. Campos e tabelas adicionais abaixo são extensões técnicas necessárias à execução dos requisitos, e serão documentados como tal.

| Tabela original | Campos e restrições principais |
|---|---|
| `utilizadores` | id, nome, email normalizado único, senha_hash bcrypt, perfil, criado_em; acrescentar estado, email_verificado_em, actualizado_em |
| `criancas` | id, codigo único, nome, data_nascimento, sexo, escola, classe, contexto_familiar, historial_clinico; acrescentar estado e timestamps |
| `responsaveis` | utilizador_id, crianca_id, tipo_relacao; único por par; acrescentar âmbito de acesso, estado, concedido_por, criado_em, revogado_em |
| `avaliacoes` | id, crianca_id, avaliador_id, data, respostas JSONB, observacoes, pontuacoes JSONB; acrescentar estado, versao_questionario, versao_regras, idade_meses, contexto_snapshot, revisao e timestamps |
| `resultados` | id, avaliacao_id único, classificacao, confianca, justificacao JSONB, prognostico, recomendacoes JSONB, modelo_ia, concordancia_profissional; acrescentar fornecedor, versao_prompt, aviso, analisado_em |
| `relatorios` | id, crianca_id, data_emissao, ficheiro_pdf; acrescentar estado, emitido_por, checksum, versao_template e expira_em |
| `relatorio_avaliacoes` | relatorio_id, avaliacao_id; chave composta única; todas as avaliações pertencem à criança do relatório |
| `logs` | id, utilizador_id, accao, data_hora, endereco_origem; acrescentar recurso_tipo, recurso_id, resultado e request_id; payload mínimo |

Extensões:

- `consentimentos`: criança, representante legal, identidade verificada no processo previsto, versão do texto, âmbito, aceite_em, revogado_em e evidência mínima. Ser cuidador não basta para declarar automaticamente representação legal.
- `sessoes`: utilizador, hash do refresh token, família de rotação, validade e revogação.
- `tokens_conta`: hashes de tokens de verificação/recuperação, validade e consumo único.
- `revisoes_profissionais`: resultado, profissional, concordância, observação, classificação alternativa facultativa, data e referência à revisão anterior. Manter histórico; actualizar o resumo em `resultados` sem apagar revisões.
- `trabalhos`: tipo, recurso_id, estado, chave de idempotência, número de tentativas, lease, timestamps e código de erro. Não duplicar todo o conteúdo clínico no payload da fila.
- `feedback`: autor, categoria, mensagem limitada, estado e datas; orientar o utilizador a não incluir dados de outras pessoas.
- `pedidos_dados`: acesso, rectificação, oposição ou eliminação; requerente, âmbito, estado, responsável e conclusão.
- `convites_acesso`: criança, destinatário, papel/âmbito, token com hash, validade, autor e aceitação.

Versões do questionário e prompt ficam em ficheiros versionados com hash imutável referenciado pela avaliação. Não permitir editar uma versão já utilizada; criar nova versão. Dados JSONB têm schemas obrigatórios. Se campos sensíveis JSONB forem cifrados ao nível da aplicação, manter a estrutura de envelope JSONB e não alegar que o conteúdo cifrado continua pesquisável; as pontuações agregadas e enums autorizados permanecem em campos próprios.

Índices: vínculos por utilizador/estado, avaliações por criança/data, relatórios por criança/data, trabalhos por estado/próxima_tentativa e logs por data/recurso. Relações de dados clínicos usam eliminação controlada; não aplicar cascatas indiscriminadas. Migrações executadas e verificadas em base vazia e base com dados fictícios.

### Pesquisa e cifragem

Guardar dados sensíveis com cifragem autenticada no servidor e chaves externas à base, além de cifragem do armazenamento e backups. Não registar chaves no código ou logs. Definir versão de chave e ensaio de rotação.

Pesquisa por código usa índice comum. Pesquisa parcial por nome, exigida pela interface, limita primeiro a consulta aos registos autorizados e desencripta os candidatos no servidor com limite e paginação consistente; não persiste índice de nome em texto simples. Medir esta abordagem no volume piloto. Se deixar de satisfazer o tempo de resposta, rever a estratégia de pesquisa cifrada e a sua exposição antes de aumentar escala; não acrescentar um índice secreto improvisado.

## Perfis e autorização

| Acção | Cuidador vinculado | Educador vinculado | Profissional vinculado | Administrador |
|---|---|---|---|---|
| Consultar criança | Âmbito concedido | Âmbito concedido | Âmbito concedido | Só com vínculo específico |
| Criar criança | Sim, com representação/acesso documentado | Com autorização documentada | Com autorização documentada | Só se actuar num âmbito autorizado |
| Editar identificação | Permissão de gestão | Não por defeito | Permissão de gestão | Não por defeito |
| Registar consentimento | Se representante legal | Não pelo simples perfil | Registar processo documentado, sem aceitar pelo representante | Gerir processo, sem aceitar pelo representante |
| Preencher avaliação | Sim | Sim | Sim | Só com papel e vínculo apropriados |
| Consultar resultado | Âmbito concedido | Âmbito concedido | Sim | Não por defeito |
| Revisão profissional | Não | Não | Sim, conta profissional verificada | Não pelo simples perfil |
| Gerar PDF | Permissão de exportação | Permissão de exportação | Permissão de exportação | Não por defeito |
| Conceder acesso | Responsável com gestão | Não por defeito | Se designado gestor | Gerir concessão documentada |
| Gerir contas e configuração | Não | Não | Não | Sim |
| Consultar logs administrativos | Não | Não | Não | Sim, com campos minimizados |

A monografia define perfis, mas não esta matriz completa. Esta é a proposta restritiva inicial. Registo público nunca concede administrador nem permite auto-validar a função de profissional. Convites expirados/revogados não concedem acesso. Não pode existir uma criança activa sem pelo menos um vínculo de gestão válido.

## Contratos REST

Prefixo `/api/v1`. Sucesso: `{ data, meta? }`. Erro: `{ error: { code, message, fieldErrors?, requestId } }`. Mensagens portuguesas compreensíveis e códigos estáveis. Usar 401 para sessão inválida, 403 para operação não permitida quando não revela recursos, 404 para recurso inexistente/inacessível, 409 para conflito, 422 para validação e 429 para limite.

| Grupo | Rotas previstas | Regras |
|---|---|---|
| Sessão | POST `/auth/registo`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/recuperacao`, `/auth/redefinicao`, `/auth/verificacao` | Limites, tokens de uso único, mensagens sem enumeração de contas |
| Conta | GET/PATCH `/me`; GET/DELETE `/me/sessoes/:id` | Só a própria conta |
| Crianças | GET/POST `/criancas`; GET/PATCH `/criancas/:id` | Acesso por vínculo e validação de dados |
| Pesquisa | POST `/criancas/pesquisa` | Nome no corpo, sem logs de conteúdo; paginação e acesso no servidor |
| Vínculos | GET/POST `/criancas/:id/responsaveis`; PATCH/DELETE `/criancas/:id/responsaveis/:uid` | Revogar vínculo em vez de apagar evidência |
| Convites | POST `/criancas/:id/convites`; POST `/convites/:token/aceitar` | Token não entra em logs; uso único |
| Consentimentos | GET/POST `/criancas/:id/consentimentos`; POST `/consentimentos/:id/revogar` | Âmbito e representação verificados |
| Questionário | GET `/questionarios/activo`; GET `/questionarios/:versao` | Schema versionado, estado revisto/demonstração |
| Avaliações | POST `/avaliacoes`; GET/PATCH `/avaliacoes/:id`; GET `/criancas/:id/avaliacoes` | Revisão optimista no PATCH; uma avaliação em rascunho mantém autor |
| Validação | POST `/avaliacoes/:id/validar` | Devolve erros, incoerências e completude |
| Análise | POST `/avaliacoes/:id/analisar`; GET `/trabalhos/:id` | Idempotency-Key; 202; permissão e consentimento revistos |
| Resultados | GET `/avaliacoes/:id/resultado` | Um resultado aceite por avaliação |
| Revisões | POST/GET `/resultados/:id/revisoes` | Profissional autorizado; histórico imutável |
| Relatórios | POST/GET `/criancas/:id/relatorios`; GET `/relatorios/:id`; GET `/relatorios/:id/pdf` | Avaliações da mesma criança; download autenticado |
| Painel | GET `/painel`; GET `/criancas/:id/evolucao` | Só dados autorizados; denominadores explícitos |
| Administração | GET/PATCH `/admin/utilizadores/:id`; GET `/admin/utilizadores`, `/admin/logs`; GET/PATCH `/admin/configuracao` | Papel administrativo; segredos nunca devolvidos |
| Apoio | POST `/feedback`; POST/GET `/pedidos-dados`; PATCH `/admin/pedidos-dados/:id` | Acesso ao pedido e tratamento auditado |

Listagens com limite máximo 50, ordenação permitida por lista explícita e resposta com `page`, `pageSize` e `total`. O schema OpenAPI documentará corpos e respostas de cada rota antes da ligação das páginas. IDs recebidos nunca são prova de autorização.

## Ciclo de vida das avaliações

Estados: `rascunho → pronta → em_fila → em_analise → concluida`. Falhas levam a `falhou`, com código de erro e tentativa explícita autorizada. Dados insuficientes mantêm a avaliação em rascunho/pronta bloqueada com erros de validação; não criam uma quinta classificação clínica.

Depois da submissão, o snapshot é imutável. Uma correcção cria avaliação derivada com referência à anterior, preservando a relação de um resultado por avaliação. A revisão humana tem estado próprio e não substitui o texto original da IA.

Guardar rascunho exige `revisao`/If-Match. Conflito entre dois separadores devolve 409 e oferece recarregar ou recuperar as alterações locais; nunca sobrescrever silenciosamente. Idempotency-Key com hash do corpo impede que o mesmo pedido de análise origine trabalhos duplicados. O worker verifica resultado existente antes de repetir após interrupção.

## Preparação e integração da IA

1. Revalidar sessão, vínculo, consentimento vigente, idade e versão do questionário.
2. Verificar obrigatórios, escala, dados desconhecidos e contradições. Não converter ausência em “nunca”.
3. Persistir a avaliação e criar trabalho de forma transaccional.
4. Normalizar texto sem alterar negações, significado ou testemunho; preservar o original protegido.
5. Substituir identificadores por código por pedido, converter nascimento em idade e remover nomes conhecidos, contactos, moradas e identificadores detectados no texto.
6. Verificar resíduos; quando a remoção não for suficientemente segura, pedir revisão do texto antes de enviar. A substituição de nomes é pseudonimização e não garante anonimato absoluto.
7. Preparar domínios, pontuações descritivas, contexto e resumo minimizado de avaliações anteriores comparáveis.
8. Separar a instrução de sistema dos dados. Observações da criança são dados não confiáveis: nunca podem alterar regras, formato ou permissões.
9. Chamar o adaptador configurado, por HTTPS e com chave apenas no servidor. Modelo e parâmetros explicitamente configurados, incluindo baixa temperatura quando suportada pelo modelo escolhido.
10. Validar JSON, enums, tamanhos, todas as justificações e recomendações, aviso e coerência com as regras operacionais aprovadas.
11. Se inválido, repetir uma vez conforme monografia; se persistir, falhar sem fabricar resultado. Não “corrigir” silenciosamente uma classificação para a tornar válida.
12. Persistir resultado aceite, modelo, fornecedor, versões e timestamps; apresentar o resultado guardado.

Formato esperado, conforme Apêndice A:

```json
{
  "classificacao": "sem_indicios | leve | moderado | severo",
  "confianca": "baixa | media | alta",
  "justificacao": { "A": "texto", "B": "texto", "C": "texto", "D": "texto" },
  "prognostico": "texto",
  "recomendacoes_clinicas": ["texto"],
  "recomendacoes_escolares": ["texto"],
  "orientacoes_familia": ["texto"],
  "aviso": "texto"
}
```

Os valores separados por `|` documentam enums, não são respostas literais aceites. O backend guarda proveniência fora do JSON clínico. Conteúdo da IA é renderizado como texto seguro; não executar HTML nem links arbitrários devolvidos pelo modelo.

Política inicial de chamadas: timeout configurável de 60 segundos por pedido; máximo de três chamadas externas por trabalho, incluindo uma eventual repetição por formato e uma alternativa de fornecedor. Sem repetição automática para 401/403 de fornecedor. Respeitar Retry-After em limites transitórios e orçamento por utilizador/dia. O total nunca cresce por combinação de repetição da fila com repetição do adaptador. Alterar orçamento depois de medir duração e custo do piloto.

Um timeout externo pode ter sido processado pelo fornecedor; registar tentativa e usar mecanismos de idempotência do fornecedor se disponíveis. A aplicação garante um resultado aceite e impede submissão duplicada, mas não promete ausência absoluta de dupla facturação externa em falhas incertas.

## Conectividade e armazenamento no navegador

Primeira versão: gravação automática no servidor depois de alterações com atraso de 1 segundo e ao mudar de etapa. Durante falha de rede, manter o formulário em memória, mostrar “Alterações por guardar” e retomar explicitamente a sincronização. A fila no servidor continua mesmo que o navegador feche; reabrir recupera estado e resultado.

Não guardar dados clínicos em localStorage, nem persistir cache de consultas ou PDFs em service worker. A primeira versão suporta interrupções durante a sessão; não promete recuperar alterações nunca sincronizadas após fechar o navegador. A interface informa essa limitação antes de sair. Um modo offline persistente será uma extensão separada com cifragem, gestão de chaves, expiração e avaliação do uso em dispositivos partilhados.

## Segurança e privacidade

- JWT de acesso de curta duração em memória; refresh token rotativo em cookie HttpOnly, Secure e SameSite, com revogação no servidor.
- Validar origem e protecção CSRF nas rotas que dependem de cookie; CORS com origens explícitas; preferir frontend e API sob a mesma origem no alojamento.
- bcrypt com custo medido no servidor; recuperação de conta por token de uso único e validade curta; terminar sessões depois de alteração de palavra-passe.
- Limites em login, pesquisas, análises e exportações; tamanho de corpo e textos limitado.
- Dados sensíveis cifrados; armazenamento de PDFs privado; download com autorização em cada pedido e `Cache-Control: no-store`.
- Sessão expirada limpa caches e dados em memória; revogação de vínculo interrompe novas leituras, exportações e trabalhos ainda não enviados.
- Auditoria de acesso relevante, alterações, análises, revisões, exportações e concessões, sem guardar narrativas clínicas nos logs.
- Consentimento revogado impede novo envio à IA; trabalho ainda pendente é cancelado. Conteúdo já enviado segue o tratamento e retenção contratados com o fornecedor, que devem ser definidos antes da operação real.
- Pedidos de eliminação abrangem registos, derivados, PDFs, cache e ciclo de expiração dos backups. Definir retenção e responsabilidades antes da publicação com dados reais.
- A lei angolana citada na monografia é referência de requisito; este plano técnico não certifica conformidade jurídica nem fixa prazos legais por suposição.

## Operação, escala e recuperação

Ambientes separados: desenvolvimento com dados fictícios; homologação; produção. Segredos por ambiente, sem copiar bases reais para desenvolvimento. Configurar base, chaves de cifragem, fornecedores, URLs, email, armazenamento e limites usando nomes documentados em `.env.example`.

PDFs renderizados de templates próprios com dados escapados, acesso externo desactivado e sem URLs de ficheiros fornecidas pelo utilizador. Relatórios grandes têm limites de número de avaliações e tamanho, ajustados após medir o piloto.

Metas iniciais de verificação: operações CRUD comuns p95 inferior a 1 segundo com 20 utilizadores simultâneos num conjunto fictício de 1 000 crianças e 10 000 avaliações; feedback visual imediato; primeira carga de interface útil em até 4 segundos no perfil de rede móvel definido no teste. São metas, não resultados já atingidos. Latência da IA é medida separadamente.

Monitorizar disponibilidade, latência, falhas por fornecedor, trabalhos presos, tempo de espera, contagem de exportações e custo estimado. Healthcheck não revela configuração. Alertas por falhas consecutivas e armazenamento quase cheio. Escalar primeiro workers e índices; rever a fila se a carga justificar outra infraestrutura.

Backups diários cifrados, retenção inicial proposta de 30 dias a compatibilizar com a política de dados; testar recuperação isolada. Metas operacionais propostas: RPO de 24 horas e RTO de 4 horas, confirmadas pelo ensaio e pelos recursos do alojamento. Migrações preferem alterações compatíveis; rollback de código não assume que é seguro desfazer migrações destrutivas.
