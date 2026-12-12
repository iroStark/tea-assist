# Execução e verificação do TEA ASSIST

## Estado e método

Estado actualizado: aplicação local implementada e verificada em modo demonstração. O [relatório de implementação](validacao/IMPLEMENTACAO.md) regista entregas, testes e limites por fase. A lista abaixo conserva os critérios de aceitação originais: caixas por marcar incluem critérios parcialmente realizados, que não devem ser confundidos com ausência de código. A activação clínica, estudo e publicação continuam pendentes.

Cada fase termina com entregáveis concretos e evidência de verificação. Registar comandos, resultados e limitações no relatório da fase. A conclusão de um teste com dados fictícios não equivale a validação clínica ou a ensaio com utilizadores reais.

## F00 Consolidar a base de implementação

Dependência: plano actual.

- [x] Criar índice de requisitos M/U/D e conservar a referência à versão da monografia; calcular hash do ficheiro fonte.
- [x] Registar decisões técnicas e formato de questionário, regra, prompt e resultado.
- [x] Criar registo de lacunas do protocolo; separar dados demonstrativos de conteúdos revistos.
- [x] Definir cenários fictícios, fluxos principais e critérios de aceitação.

Saída: contratos documentados e backlog rastreável. As lacunas clínicas bloqueiam a activação clínica correspondente, não o desenho dos componentes e fluxos.

## F01 Criar as estruturas do projecto

Dependência: F00.

- [x] Criar monorepo, aplicações web/API e pacotes UI/contratos/configuração.
- [ ] Fixar versões compatíveis e criar lockfile, lint, formatação, verificação de tipos e scripts.
- [x] Configurar variáveis de ambiente validadas, `.env.example`, ignore de segredos e dados privados.
- [x] Configurar PostgreSQL local, migrações, dados fictícios e modo demonstração explícito.
- [x] Criar formato comum de erros, request ID, cliente HTTP e esqueleto OpenAPI.
- [x] Criar CI para qualidade, testes e build; sem segredos de produção em pull requests.

Saída: arranque documentado numa máquina limpa e build web/API; estrutura vazia utilizável, sem páginas de negócio improvisadas.

## F02 Construir a biblioteca visual

Dependência: F01.

- [x] Tokens, tipografia, cores, escalas, raios, estados e movimento.
- [x] AppIcon e mapa semântico Hugeicons.
- [x] Button/IconButton e variantes.
- [x] FormField, TextField, PasswordField, TextArea, DateField e SearchField.
- [x] Combobox e AsyncCombobox com pesquisa, teclado e estados completos.
- [x] DataTable, DataCardList, filtros, paginação e menus de acções.
- [ ] Card, Badge, Alert, Toast, Dialog, Drawer, Tabs, Skeleton, EmptyState e ErrorState.
- [ ] Galeria local e documentação de propriedades, comportamento e acessibilidade.

Saída: componentes demonstráveis a 360, 390, 768, 1024 e 1440 px; testes de teclado e interacção do combobox; contraste medido nas combinações usadas. Toda selecção por lista tem pesquisa. Nenhum módulo avança contornando esta biblioteca.

## F03 Construir estruturas de navegação e persistência

Dependência: F01–F02.

- [x] AppShell e layouts de autenticação, lista, formulário, detalhe, avaliação, relatório e administração.
- [x] Menu lateral e navegação inferior; áreas seguras, teclado virtual e orientação.
- [x] Criar modelos e migrações das tabelas originais e extensões.
- [x] Implementar serviços comuns de autorização, cifragem, auditoria e transacções.
- [x] Criar fila persistente, contratos de trabalho e armazenamento privado abstracto.

Saída: modelos de página com dados fictícios e base migrada; constraints e rollback seguro das migrações de desenvolvimento verificados.

## F04 Contas, permissões e consentimento

Dependência: F03.

- [x] Registo, login, verificação de email, recuperação, refresh, logout e sessões.
- [x] Perfis com verificação, vínculos, convites e políticas por recurso.
- [x] Consentimento versionado, revogação e pedidos sobre dados.
- [x] Ligar páginas de autenticação aos serviços reais.

Saída: matriz de acesso testada com duas famílias e profissionais distintos; nenhum acesso cruzado por IDs, listagens, pesquisa ou exportação. Não é necessário enviar emails reais a terceiros para testar: usar transporte local de desenvolvimento e testes de entrega controlados.

## F05 Crianças e responsáveis

Dependência: F04.

- [x] Cadastro, edição, pesquisa, filtros e perfil.
- [x] Cálculo de idade, contexto escolar/familiar e historial clínico.
- [x] Associação e revogação de acessos.
- [x] Tabela/cartões e validações conectados à API.

Saída: ciclo criar–consultar–editar persistente e autorizado; nascimento futuro e fronteiras etárias testados.

## F06 Avaliação e recuperação

Dependência: F05; questionário demonstrativo disponível, questionário revisto necessário para análise real.

- [x] Motor de formulário versionado com A–D, frequências e contexto.
- [x] Oito etapas, revisão e localização dos erros.
- [x] Rascunho, autosave, revisão optimista, estados de rede e retoma.
- [ ] Completude, dados desconhecidos, pontuações descritivas e regras de coerência.
- [x] Snapshot imutável e submissão idempotente.

Saída: avaliação sobrevive a navegação e interrupções previstas; duas abas não sobrescrevem dados; valores ausentes não viram zero. Perguntas demonstrativas estão marcadas e impedidas de iniciar análise real.

## F07 IA e resultados

Dependência: F06; credenciais de desenvolvimento e protocolo revisto para chamadas reais.

- [x] Adaptadores OpenAI/Claude, modelo configurável e segredos no servidor.
- [ ] Preparação, minimização, pseudonimização e detecção de resíduos.
- [x] Prompt versionado derivado do Apêndice A e contrato JSON.
- [ ] Validação de estrutura e das regras revistas; limites e protecção contra instruções no texto de observações.
- [x] Timeout, orçamento de chamadas, alternativa de fornecedor e idempotência do trabalho.
- [x] Persistir resultado validado e proveniência; ecrã de resultado completo.

Saída: integração verificada com respostas controladas, falhas e pelo menos chamadas reais autorizadas com dados fictícios. Resultado inválido não chega à interface como válido. Sem credenciais, a fase mantém-se parcialmente concluída, com adaptador de teste claramente identificado.

## F08 Revisão, histórico e evolução

Dependência: F07.

- [x] Concordância/discordância, observação, autoria e versões de revisão.
- [x] Linha temporal, filtros e gráficos comparáveis.
- [x] Tratamento de avaliação única e mudança de questionário.

Saída: revisão humana não apaga a IA; gráficos correspondem à base e não misturam escalas incompatíveis.

## F09 PDF, painel e administração

Dependência: F08.

- [x] Selecção de avaliações e conteúdo mínimo por finalidade.
- [x] Template de impressão, trabalho de geração, armazenamento e download privado.
- [x] Painel com métricas reais do âmbito autorizado.
- [x] Gestão de contas, auditoria, configuração, feedback e pedidos de dados.

Saída: PDF gerado, aberto e inspeccionado em cenários curto e longo, com textos extensos, gráficos e múltiplas avaliações; cálculos do painel conferidos com dados conhecidos.

## F10 Verificação integrada e preparação do estudo

Dependência: F04–F09.

- [ ] Testar jornadas completas de cada perfil em computador, tablet e telemóvel.
- [x] Testar privacidade, revogação, exportações e erros de autorização.
- [ ] Testar ligação lenta/intermitente, timeout e reinício do worker.
- [ ] Executar verificações de acessibilidade e testes manuais com teclado/leitor de ecrã.
- [ ] Medir desempenho e corrigir problemas demonstrados.
- [x] Preparar protocolo de usabilidade e comparação com especialistas, com vinhetas fictícias.
- [ ] Executar sessões reais quando participantes e condições estiverem disponíveis; registar resultados sem fabricar dados.

Saída: relatório de verificação técnica e estado separado da validação com participantes. Resultados académicos permanecem por recolher até serem efectivamente produzidos.

## F11 Publicação e entrega operacional

Dependência: verificação técnica aprovada, serviços configurados e pendências de operação real resolvidas.

- [ ] Escolher alojamento compatível, região, base de dados e armazenamento privado; documentar custos e responsável.
- [ ] Configurar HTTPS, origem, segredos, email, cifragem, políticas de retenção e fornecedores.
- [ ] Ensaiar migração, backup, recuperação e rollback em homologação.
- [x] Criar conta administrativa por mecanismo controlado, sem palavra-passe fixa de demonstração.
- [ ] Publicar, executar smoke tests e verificar ausência de fixtures, galeria pública e segredos no bundle.
- [x] Entregar manual do utilizador, manual de instalação, operação, recuperação e limitações conhecidas.
- [ ] Preparar pacote do código-fonte, migrações, versões e instruções para o suporte digital mencionado na monografia, sem credenciais ou dados reais.

Saída: instalação reproduzível, aplicação operacional e relatório de entrega. A publicação depende da infraestrutura e credenciais concretas; o plano não presume que já existam.

## Matriz mínima de testes

| Área | Cenários de aceitação |
|---|---|
| Idade | Antes de 5 anos, quinto aniversário, 10 anos e 11 meses, décimo primeiro aniversário, data futura e ano bissexto |
| Questionário | Zero válido, ausência distinta, valor fora de 0–4, item inverso, pergunta desconhecida, mudança de versão |
| Autorização | Acesso cruzado em detalhe, pesquisa, combobox, PDF, fila, gráficos e estatísticas; perfil forjado |
| Sessão | Expiração, refresh concorrente, revogação, troca de conta e recuperação de palavra-passe |
| Consentimento | Ausente, expirado se aplicável, revogado antes de enviar, revogado durante trabalho e representante sem autoridade |
| IA | JSON inválido, enum inválido, campo ausente, classificação incoerente, timeout, 429, falha dos dois fornecedores e texto com instruções maliciosas |
| Minimização | Nome, escola, telefone, email, morada e identificadores no texto; não remover negações ou alterar significado |
| Concorrência | Duplo clique, reenvio, reinício do worker, lease expirado e edição em duas abas |
| Interface | Todos os selects pesquisáveis, foco, labels, erros, zoom e controlos sem sobreposição |
| Responsividade | 320, 360, 390, 768, 820, 1024, 1280 e 1440 px; tablet de toque amplo; retrato/paisagem |
| Rede | Rede móvel lenta, perda durante autosave, falha após submissão e retoma de consulta do trabalho |
| PDF | Identificação autorizada, texto longo, tabelas multipágina, ausência de revisão e selecção de várias avaliações |
| Histórico | Uma avaliação, versões diferentes e correcção sem apagar versão anterior |
| Operação | Base vazia, migração incremental, backup recuperado e ausência de dados privados nos logs |

Testes unitários para regras puras; integração com PostgreSQL real de teste para constraints/transacções; API para autorização; navegador para jornadas e componentes interactivos. Evitar testes que apenas repitam a implementação ou snapshots frágeis de tudo. Executar verificações proporcionais a cada alteração; repetir o conjunto completo antes da entrega integrada.

## Evidências a manter

| Evidência | Local previsto |
|---|---|
| Rastreabilidade e estado por requisito | `docs/05-CORRESPONDENCIA-E-DECISOES.md` |
| Decisões técnicas novas | `docs/decisoes/` |
| Contratos REST | `docs/api/openapi.yaml` |
| Relatório por fase | `docs/validacao/fase-NN.md` |
| Revisão do questionário/regras | `docs/validacao/protocolo.md` |
| Medidas de desempenho e acessibilidade | `docs/validacao/qualidade.md` |
| Usabilidade e comparação com especialistas | Ambiente/documentação de investigação com acesso apropriado |
| Instalação, backup e recuperação | `docs/operacao/` |

## Definição de tarefa concluída

Uma tarefa só está concluída quando utiliza a estrutura comum, tem validações e permissões no servidor, apresenta estados de falha, funciona nos dispositivos aplicáveis, passa as verificações pertinentes e actualiza a documentação afectada. Uma demonstração visual isolada não conclui um módulo persistente.

Não fixar datas de entrega antes de medir a primeira fase de implementação e resolver a disponibilidade do protocolo e dos serviços externos. A ordem e os critérios acima permitem avançar sem depender de estimativas artificiais.
