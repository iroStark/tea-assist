# Módulos e fluxos do TEA ASSIST

## Regras comuns a todos os ecrãs

Cada página terá título, contexto curto, acção principal e estados de carregamento, vazio, erro e acesso não permitido. Componentes e contratos são os definidos nos documentos de sistema visual e arquitectura. Dados apresentados nas demonstrações serão fictícios e identificados.

Os caminhos abaixo são rotas do frontend. URLs contêm IDs opacos, nunca nomes ou informação clínica. Todas as selecções em listas usam combobox pesquisável. Mensagens, validações e ícones são partilhados.

## M01 Contas e sessões

Rotas: `/entrar`, `/registar`, `/recuperar-acesso`, `/redefinir-palavra-passe`, `/verificar-email`, `/conta`.

- Entrada: email e palavra-passe, mostrar/ocultar, ligação para recuperação e registo.
- Registo: nome, email, palavra-passe, confirmação e perfil solicitado em combobox. Educador/profissional seguem processo de verificação; administrador não aparece como opção pública.
- Recuperação: confirmação genérica de envio, token com validade, alteração de palavra-passe e revogação de sessões.
- Conta: identificação, sessões activas, alteração de palavra-passe e terminar sessão.
- Aceitação dos termos da conta é distinta do consentimento para tratar os dados de uma criança.
- Sessão expirada preserva, na mesma aba e em memória, alterações ainda não enviadas durante a reautenticação; não as revela se entrar outra conta. Sair explicitamente limpa dados.

Aceitação: login e logout reais; links inválidos/expirados tratados; perfis não podem ser elevados pelo cliente; nenhuma lista ou página protegida aparece antes da verificação da sessão.

## M02 Painel inicial

Rota: `/inicio`.

Cartões de crianças acessíveis, avaliações concluídas, rascunhos e revisões pendentes quando aplicável. Lista de avaliações recentes, acesso rápido a registar criança e iniciar avaliação, e estado de ligação quando necessário.

Contadores respeitam o âmbito de acesso. Distinguir avaliações concluídas, trabalhos em processamento e tentativas falhadas. Sem resultados, apresentar instrução para começar; não mostrar percentagens de sucesso ou exactidão fictícias. Distribuições por faixa etária usam idade no momento da avaliação quando contam avaliações e idade actual quando contam crianças, com indicação explícita.

## M03 Crianças e responsáveis

Rotas: `/criancas`, `/criancas/nova`, `/criancas/:id`, `/criancas/:id/editar`, `/criancas/:id/acessos`.

Lista em DataTable/DataCardList: código, nome, idade, situação escolar, última avaliação e estado. Pesquisa por nome/código; filtros por estado e faixa etária; acções ver perfil, editar conforme permissão e iniciar avaliação.

Formulário organizado em identificação, escola, contexto familiar e historial clínico:

| Campo | Componente | Regra |
|---|---|---|
| Código | Campo de leitura | Gerado no servidor, único |
| Nome | TextField | Obrigatório; tamanho limitado |
| Nascimento | DateField | Obrigatório; data válida, não futura |
| Idade | Texto calculado | Anos e meses; nunca editável manualmente |
| Sexo registado | Combobox | Opções documentadas; distinguir não informado |
| Escola | TextField | Contextual, conforme frequência escolar |
| Classe | Combobox pesquisável | Lista configurada para o contexto local, com opção de indicação complementar |
| Contexto familiar | TextArea | Opcional, ajuda e limite de caracteres |
| Historial clínico | TextArea | Opcional, informação relevante com origem identificada |

Limites iniciais: nome/escola até 150 caracteres e narrativas até 4 000, centralizados nos contratos. Ajustar com o questionário antes de fixar v1. Não exigir informação que a monografia não tornou obrigatória sem documentar a decisão.

Perfil: resumo, avaliações, evolução, relatórios e responsáveis. A idade actual pode ultrapassar o intervalo depois de existirem avaliações; manter consulta do histórico e explicar a limitação de novas análises.

Acessos: convidar por email, escolher perfil/âmbito, indicar relação, aceitar convite e revogar. O consentimento e a autoridade para conceder acesso devem ser verificáveis. Não permitir descobrir crianças de outras contas numa pesquisa de associação.

## M04 Consentimento e pedidos sobre os dados

Rota contextual: `/criancas/:id/consentimento`. Pedidos: `/conta/dados`.

Mostrar finalidade, categorias de dados, destinatários incluindo fornecedores de IA, acesso, retenção definida e contacto responsável. Identificar representante legal e versão do texto. Checkbox desmarcada por defeito; registar aceitação efectiva e data. Permitir consulta e revogação.

Não confundir consentimento com um botão genérico “Continuar”. Sem consentimento válido, permitir apenas o mínimo necessário ao processo de registo; bloquear análise e tratamento clínico que dele dependem. Usar dados fictícios para demonstrações antes desta configuração.

Pedidos de acesso, rectificação, oposição ou eliminação têm número, estado, âmbito e resposta documentada. A administração acompanha a execução, incluindo PDFs e derivados, sem expor conteúdo clínico por defeito.

## M05 Avaliação estruturada

Rotas: `/avaliacoes`, `/avaliacoes/nova`, `/avaliacoes/:id/preencher`, `/avaliacoes/:id`.

Lista comum com criança, avaliador, data, estado, versão e acções permitidas. Avaliador ligado à conta autenticada; o utilizador não escreve livremente o nome de outra pessoa para assumir a autoria.

### Etapas

| Etapa | Conteúdo | Validação e comportamento |
|---|---|---|
| 1 Criança e contexto | Criança em combobox, avaliador, idade e consentimento | Confirmar acesso, intervalo etário e condições de início |
| 2 Domínio A | Comunicação e interacção social | Itens versionados; frequência 0–4 |
| 3 Domínio B | Comportamentos repetitivos, interesses e sensorial | Itens versionados; frequência 0–4 |
| 4 Domínio C | História do desenvolvimento e início dos sinais | Perguntas, fonte e formato definidos no protocolo; sem forçar frequência a substituir idade de início |
| 5 Domínio D | Impacto social, escolar, familiar e apoio necessário | Frequências e contexto conforme o questionário revisto |
| 6 Observações | Relato familiar/escolar, intervenções anteriores e contexto | Limites, orientação sobre identificação e coerência |
| 7 Revisão | Respostas por domínio, dados em falta e contradições | Links para corrigir; resumo dos dados a enviar; confirmar análise |
| 8 Resultado | Estado do processamento e ligação ao resultado guardado | Falha ou espera não é classificação; repetir quando permitido |

Esta organização em oito passos é decisão de interface. O conteúdo clínico vem do questionário revisto, não da necessidade de preencher oito ecrãs.

### Contrato das perguntas

Cada pergunta tem `id`, `version`, `domain`, `label`, `hint`, `responseType`, `required`, `options`, `scoringDirection`, `sourceReference` e regras de aplicabilidade. `responseType` permite escala, texto, data/idade ou escolha; as frequências mantêm 0–4. Não assumir que todos os comportamentos têm a mesma direcção de pontuação. O protocolo define como agregar, tratar itens inversos e denominadores.

As pontuações por domínio são descritivas. Não converter totais em classificação por limiares criados durante programação. A opção “Não sei informar”, quando prevista, é distinta das frequências e não conta como zero. Se informação obrigatória não estiver disponível, guardar rascunho e explicar o que falta.

### Guardar e retomar

- Guardar automaticamente e mostrar hora da última sincronização.
- Voltar às etapas sem apagar respostas; guardar rascunho sem exigir completude.
- Ao mudar a criança depois de haver respostas, iniciar avaliação separada e evitar associar respostas à criança errada.
- Antes da análise, o servidor verifica novamente todos os requisitos.
- Se a rede cair, conservar alterações em memória e indicar o que falta sincronizar.
- Duplo clique, actualização da página e consulta por outro separador não geram trabalhos duplicados.
- Depois de submeter, apresentar estados reais: em fila, em análise, concluída ou falhou. Não usar percentagem de progresso simulada.

## M06 Resultados e prognóstico

Rota: `/avaliacoes/:id/resultado`.

Cabeçalho com criança, data, avaliador e indicação “Classificação estimada”. A primeira vista inclui resultado e confiança qualitativa. A classificação pública segue a monografia: Sem indícios de TEA; Compatível com TEA leve; Compatível com TEA moderado; Compatível com TEA severo.

Secções obrigatórias:

1. Resumo e limitação da análise.
2. Justificação dos domínios A, B, C e D.
3. Prognóstico contextualizado.
4. Recomendações clínicas.
5. Recomendações escolares.
6. Orientações familiares.
7. Revisão profissional e histórico das revisões.

Podem existir duas abas — Resumo e Fundamentação — desde que todas as secções permaneçam acessíveis e imprimíveis. Informação técnica de modelo/versão fica em área de proveniência para quem precisa dela, sem dominar a leitura clínica. Confiança não significa precisão validada.

Se um resultado não passar a validação, mostrar mensagem de processamento falhado e próxima acção; não apresentar JSON parcial como análise válida. Não substituir o resultado por textos fixos supostamente personalizados.

## M07 Revisão profissional

Inserida no resultado e acessível por `/revisoes` aos profissionais autorizados.

Mostrar “Ainda sem revisão” por defeito; concordância não pode iniciar como verdadeiro nem falso. O profissional escolhe Concordo/Discordo com controlos claros, acrescenta observação e, se discordar, pode registar uma classificação alternativa. Observação obrigatória na discordância é decisão operacional proposta.

Guardar autor, data e versão do resultado. Nova revisão preserva a anterior. A classificação da IA permanece separada da apreciação humana. A monografia prevê aperfeiçoar o prompt com este feedback; nenhuma revisão altera automaticamente o prompt activo.

## M08 Histórico e evolução

Rota: `/criancas/:id/historico`.

Linha cronológica, filtros por período/avaliador/estado, acesso ao resultado e selecção de avaliações para PDF. Gráficos de pontuação por domínio apenas entre questionários e regras comparáveis. Classificação é apresentada como categoria ao longo do tempo, sem lhe atribuir uma distância numérica inventada.

Se houver uma única avaliação, mostrar ponto e explicação de que ainda não existe série temporal. Se mudarem as perguntas ou a regra de pontuação, marcar a mudança e separar séries. Disponibilizar tabela textual acessível com as mesmas medidas.

Comparações descrevem alterações nas respostas registadas; o sistema não declara eficácia de uma intervenção apenas a partir da linha do gráfico.

## M09 Relatórios PDF

Rotas: `/relatorios`, `/criancas/:id/relatorios/novo`, `/relatorios/:id`.

Escolher criança, período e avaliações autorizadas. Apresentar finalidade/destinatário e conjunto de campos a incluir, com predefinição mínima apropriada. Relatórios escolares não devem incluir automaticamente todo o historial clínico. A selecção de formato/finalidade usa combobox pesquisável.

PDF com: identificação mínima necessária; data de emissão e responsável; avaliações incluídas; respostas/pontuações relevantes; classificações estimadas; justificações; prognóstico; recomendações; revisão profissional, quando existe; evolução comparável; indicação de apoio à avaliação presencial.

Gerar em trabalho assíncrono, mostrar estado e disponibilizar download autenticado. Permissão verificada na geração e no download. O template utiliza os mesmos princípios tipográficos da interface, adaptados ao papel, com cabeçalhos de tabela repetidos e paginação legível.

Relatórios correspondem a snapshots: uma revisão posterior não altera silenciosamente um PDF já emitido. Gerar nova edição e identificar a data. Exportação JSON não é requisito central e fica fora da primeira versão, evitando duplicar canais de exportação antes de os controlar.

## M10 Administração e apoio

Rotas: `/administracao/utilizadores`, `/administracao/auditoria`, `/administracao/configuracao`, `/administracao/pedidos-dados`, `/ajuda`.

- Contas: estado, perfil solicitado, verificação, bloqueio e revogação de sessões; alterações auditadas.
- Auditoria: actor, acção, recurso, data, resultado e identificador de pedido; filtros pesquisáveis.
- Configuração: fornecedor activo, modelos permitidos, limites e estado das integrações. Segredos configurados no servidor, nunca mostrados em campos de leitura.
- Questionário/prompt: consultar versão activa e metadados de revisão. Publicação de nova versão segue processo técnico e revisão; não criar editor livre que permita alterar critérios em produção sem rastreabilidade.
- Ajuda: orientações de uso, explicação da escala, contacto e formulário de feedback.

## M11 Validação académica

Preparar ambiente separado para vinhetas fictícias e testes com utilizadores. A monografia apresenta uma amostra planeada de 30 participantes e estrutura do Capítulo III, mas não contém resultados preenchidos.

Produzir protocolo de execução, instrumentos de recolha, dados de teste e exportação de investigação autorizada nesse ambiente. Recolher avaliação dos especialistas de forma independente quando o protocolo exigir comparação sem influência da IA. Registar versão do modelo/prompt, caso, classificação humana, clareza/utilidade das recomendações e observações de usabilidade.

Indicadores possíveis, a fechar no protocolo: conclusão de tarefas, tempo, erros, satisfação, concordância entre classificações e apreciação das recomendações. Definir denominadores, método e incerteza antes do cálculo. Não apresentar resultados de dados simulados como validação clínica. O plano entrega a capacidade e os instrumentos; a realização com participantes depende do recrutamento e da revisão responsável do estudo.

## Fluxo completo de referência

```text
Criar conta → verificar acesso → entrar
  → registar criança e representação → registar consentimento
  → associar responsáveis autorizados
  → iniciar avaliação → preencher A/B/C/D e contexto
  → guardar → rever → corrigir incoerências
  → submeter → preparar dados → analisar → validar resposta
  → consultar resultado → registar revisão profissional
  → acompanhar histórico → emitir PDF autorizado
```

Todas as fases têm retorno e recuperação claros. Cada módulo será considerado concluído quando o fluxo funcionar com persistência real, permissões e estados de falha verificados.
