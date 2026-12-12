# Sistema visual do TEA ASSIST

## Objectivo e regras

Criar uma identidade consistente para todas as páginas, incluindo estados de erro e ecrãs administrativos. A biblioteca de componentes será construída e demonstrada antes dos módulos. Estes valores são decisões de design que concretizam a acessibilidade e a adaptação móvel pedidas; a monografia não define cores ou medidas exactas.

Regras obrigatórias:

- Hugeicons em toda a interface, com um componente central `AppIcon`.
- Botões, campos, comboboxes, tabelas, cabeçalhos e mensagens partilhados.
- Todo campo de texto tem label visível, ícone adequado, placeholder e texto de ajuda apropriado ao contexto.
- Toda lista de selecção tem pesquisa, mesmo quando possui poucas opções.
- Labels e informação essencial continuam visíveis depois do preenchimento.
- Valores de cor, espaço, raio, sombra e tipografia vêm de tokens.
- Alterações globais fazem-se na biblioteca; páginas não copiam nem redesenham componentes.
- Português coerente com o contexto angolano: utilizador, palavra-passe, registo, telemóvel, ficheiro, guardar, avaliação.

## Identidade e tokens

| Token | Valor inicial | Aplicação |
|---|---|---|
| `color.brand.700` | `#115E59` | Botão principal, links e selecção |
| `color.brand.800` | `#134E4A` | Hover e acção pressionada |
| `color.brand.50` | `#F0FDFA` | Fundos de realce discreto |
| `color.canvas` | `#F6F8FA` | Fundo da aplicação |
| `color.surface` | `#FFFFFF` | Cartões, formulários e tabelas |
| `color.text` | `#172B3A` | Texto principal |
| `color.textMuted` | `#526473` | Descrições e ajuda |
| `color.border` | `#DCE4E9` | Divisórias decorativas |
| `color.controlBorder` | `#788A98` | Limite identificável dos campos |
| `color.focus` | `#0F766E` | Foco visível |
| `color.danger` | `#B42318` | Erros e acções destrutivas |
| `color.warning` | `#8A4B08` | Informação que requer atenção |
| `color.info` | `#175CD3` | Mensagens informativas |
| `color.success` | `#18794E` | Confirmação de operações |

Validar contraste nas combinações efectivamente utilizadas antes de estabilizar os tokens. Estados clínicos não reutilizam automaticamente a semântica de sucesso/erro. As classificações terão etiquetas neutras e texto completo, evitando associar uma criança a um semáforo de valor.

Tipografia: `system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif`, sem dependência de fontes externas. Corpo 16 px/1,5; labels e ajuda 14 px; metadados 12–14 px; títulos 24–32 px no computador e 22–28 px no móvel. Pesos 400, 500, 600 e 700.

Espaçamento: 4, 8, 12, 16, 20, 24, 32, 40 e 48 px. Campos e botões com raio de 12 px; cartões e painéis de 16 px; etiquetas de 8 px. Sombras suaves apenas em elementos sobrepostos e superfícies que necessitem de separação. Animações de 120–180 ms, respeitando preferência por movimento reduzido.

Largura máxima de conteúdo de 1440 px; formulários de leitura longa até 800 px. Margens laterais de 16 px em telemóvel, 24 px em tablet e 32 px em computador.

## Hugeicons

Usar `@hugeicons/react` com `@hugeicons/core-free-icons`, estilo Stroke Rounded, através de `AppIcon`. A integração oficial disponibiliza o componente `HugeiconsIcon` e propriedades de tamanho, cor e espessura. [Documentação oficial](https://hugeicons.com/docs/integrations/react/quick-start).

Decisões do projecto: 20 px em campos e botões, 24 px na navegação, traço 1,5 e `currentColor`. Criar um mapa semântico para criança, utilizador, escola, calendário, pesquisa, avaliação, relatório, histórico, confirmação, alerta, ajuda, ligação e sair. Confirmar os nomes exportados ao instalar os pacotes; o mapa evita espalhar nomes específicos da biblioteca pelas páginas.

Ícones decorativos ficam ocultos do leitor de ecrã. Botões só com ícone têm nome acessível e tooltip. Um ícone não substitui um label nem uma mensagem de erro. Não misturar emojis e outras bibliotecas como iconografia funcional.

## Botões personalizados

Componente `Button`: `variant`, `size`, `leadingIcon`, `trailingIcon`, `loading`, `disabled`, `fullWidth` e `type`. Links usam componente próprio com a mesma apresentação quando apropriado.

| Variante | Visual | Exemplos |
|---|---|---|
| Principal | Verde petróleo, texto branco | Guardar criança, continuar, analisar |
| Secundário | Branco, borda e texto da marca | Voltar, ver histórico |
| Discreto | Fundo transparente | Cancelar, limpar filtros |
| Destrutivo | Vermelho, texto branco | Confirmar eliminação autorizada |
| Só ícone | Área quadrada, label acessível | Mostrar palavra-passe, abrir acções |

Alturas: compacto 40 px apenas em superfícies de rato; normal 48 px; destacado 52 px. Em dispositivos de toque, alvo mínimo de 44 px. Padding horizontal normal de 16–20 px; ícone separado do texto por 8 px. Uma acção principal por área de decisão.

Estados demonstrados: normal, hover, foco, pressionado, desactivado e carregamento. Carregamento mantém largura e texto contextual, como “A guardar…”, e impede duplo envio. Razões relevantes para desactivação aparecem em ajuda próxima. Confirmação de eliminação identifica o registo e a consequência.

## Campos de texto

`FormField` compõe label, marca de obrigatório, controlo, ajuda, erro e contador. `TextField`, `PasswordField`, `TextArea`, `DateField` e `SearchField` usam o mesmo contrato de apresentação.

Estrutura:

```text
Nome da criança *
┌──────────────────────────────────────────┐
│ [ícone]  Escreva o nome completo          │
└──────────────────────────────────────────┘
Use o nome que consta no registo da criança.
```

Ícone inicial sem interceptar o clique e com padding reservado; textarea com ícone no topo à esquerda. Labels acima do campo; ajuda abaixo; erro associado com `aria-describedby` e `aria-invalid`. O placeholder é um exemplo, nunca o único rótulo. A pesquisa usa ajuda breve ou visualmente discreta. Dados sensíveis não surgem em exemplos.

| Campo | Placeholder | Ajuda |
|---|---|---|
| Nome | Escreva o nome completo | Use o nome que consta no registo. |
| Email | nome@exemplo.com | Será utilizado para aceder à conta. |
| Escola | Escreva o nome da escola | Preencha se a criança frequenta uma escola. |
| Observações | Descreva situações observadas em casa ou na escola | Indique exemplos e evite identificar outras pessoas. |
| Pesquisa | Pesquisar por nome ou código | Os resultados respeitam o seu acesso. |

Validação depois de sair do campo e no envio; revalidar durante a correcção. Ao enviar um formulário inválido, focar o resumo de erros e oferecer links para os campos. Preservar texto em falhas de rede. Contadores e limites iguais no cliente e no servidor. Palavra-passe com opção mostrar/ocultar e suporte a gestores de palavras-passe.

## Combobox pesquisável obrigatório

Componentes `Combobox` e `AsyncCombobox`, com os mesmos tokens e estados. Listas de escolha nunca serão substituídas por selects sem pesquisa. Essa regra inclui número de linhas por página e filtros administrativos.

Contrato: `label`, `placeholder`, `hint`, `icon`, `value`, `options` ou `loadOptions`, `onChange`, `required`, `clearable`, `disabled`, `error` e `loading`. Cada opção tem identificador estável, label e descrição opcional. Pesquisa e valor escolhido são estados distintos; escrever sem escolher não preenche o valor.

Comportamento:

- Abrir com clique, toque ou teclado; exibir pesquisa com ícone e “Pesquisar opções…”.
- Filtrar sem distinguir maiúsculas e acentos; manter visível a opção seleccionada.
- Pesquisa remota com atraso de 300 ms, cancelamento de pedidos antigos e paginação.
- Nunca sugerir crianças, utilizadores ou resultados fora das permissões.
- Mostrar “Sem opções disponíveis”, “Nenhum resultado”, carregamento e erro com repetição.
- Limpar quando opcional; não limpar silenciosamente um campo obrigatório.
- Opção seleccionada reconhecível por texto e marca visual.
- No móvel, usar painel adequado ao espaço e ao teclado virtual; preservar o mesmo comportamento de escolha e pesquisa.
- Menus de acções como editar ou eliminar continuam menus de acções; não são selects de dados.
- Escala 0–4 usa grupo de opções de frequência, não dropdown. Checkbox e consentimento mantêm semântica de confirmação.

O comportamento acessível seguirá o padrão de combobox da WAI-ARIA: nome acessível, estado expandido, relação com a lista e navegação por teclado. Implementar setas para percorrer, Enter para escolher e Escape para fechar, preservando as funções normais de edição de texto. [Padrão de referência](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

## Tabelas padronizadas

`DataTable` recebe definição de colunas, linhas, paginação, ordenação, filtros, estado e representação móvel. As páginas fornecem dados e acções; a tabela controla a apresentação comum. Preferir HTML semântico de tabela; não atribuir semântica de grelha editável a uma tabela de leitura.

Anatomia: título e contagem; pesquisa; filtros pesquisáveis; filtros activos e limpar; cabeçalho; corpo; estado vazio/erro; rodapé com total e navegação. Cabeçalho claro, linhas de pelo menos 56 px, alinhamento de números à direita e acções num local constante. Cabeçalhos ordenáveis têm botões e anunciam a direcção.

Paginação no servidor: 10, 25 ou 50 registos por página, escolhidos em combobox com pesquisa. Pesquisa e filtros reiniciam a página. Dados clínicos e nomes não são colocados em URLs; filtros sensíveis mantêm-se em estado local e pedidos protegidos. Preferências não sensíveis podem persistir.

No telemóvel, os mesmos dados surgem em `DataCardList`, com label para cada valor e acesso às mesmas acções. No tablet, alternar tabela/cartões conforme largura efectiva. Tabelas analíticas largas podem ter deslocamento horizontal dentro do componente, com indicação acessível; a página não deve ganhar deslocamento horizontal.

Selecção em lote só onde exista uma operação concreta autorizada; seleccionar todas as linhas significa a página visível, salvo indicação explícita. Exportar verifica novamente o âmbito no servidor. Sem dados, mostrar orientação e acção útil; sem resultados de filtro, oferecer limpar filtros.

## Componentes de domínio

| Componente | Responsabilidade |
|---|---|
| `ChildSummary` | Código, nome autorizado, idade e contexto resumido |
| `AssessmentStepper` | Etapa actual, progresso e retorno às etapas anteriores |
| `FrequencyScale` | Cinco frequências 0–4 com texto; nenhuma pré-seleccionada |
| `DomainSection` | Título A–D, instruções e perguntas versionadas |
| `SaveStatus` | Por guardar, a guardar, guardado ou falha |
| `ConnectivityNotice` | Estado real da ligação e consequência para a acção |
| `ResultBadge` | Classificação estimada com texto acessível |
| `ConfidenceLabel` | Baixa, média ou alta; sem percentagens |
| `DomainExplanation` | Justificação e referência às respostas utilizadas |
| `RecommendationsPanel` | Recomendações clínicas, escolares e familiares |
| `ProfessionalReview` | Concordância, discordância e observação |
| `EvolutionChart` | Séries comparáveis, legenda e alternativa textual |
| `ConsentSummary` | Representante, versão, âmbito e estado do consentimento |

## Layouts e adaptação

| Faixa de apresentação | Estrutura |
|---|---|
| 320–767 px | Uma coluna; cartões; navegação inferior; diálogos em painel ou ecrã completo |
| 768–1199 px | Apresentação de tablet, navegação inferior, uma ou duas colunas |
| 1200 px ou mais | Menu lateral de 256 px e conteúdo amplo |

Tablets de grande resolução com apontador principal de toque mantêm navegação móvel, mesmo acima do limite de largura. Usar largura, orientação e características do apontador sem depender exclusivamente do nome do dispositivo. Testar dispositivos híbridos. É uma regra de produto, não uma identificação infalível de hardware.

Respeitar áreas seguras, teclado virtual, zoom, orientação e altura dinâmica do navegador. A barra inferior não cobre mensagens nem o último campo. Formulários por etapas usam barra Guardar/Voltar/Continuar contextual; a navegação global é recolhida nesse fluxo.

Layouts reutilizáveis: `AuthLayout`, `AppShell`, `ListPage`, `FormPage`, `DetailPage`, `AssessmentLayout`, `ReportPage` e `AdminPage`. Todos têm título, descrição curta, acção principal, conteúdo, estados e navegação de retorno consistentes.

## Acessibilidade e catálogo

Meta de projecto: WCAG 2.2 AA, sujeita a verificação. Testar contraste, foco, teclado, zoom a 200%, leitura dos erros, ordem dos títulos, nomes acessíveis, movimento reduzido e ausência de informação dependente apenas de cor. Verificação automática complementada por testes manuais com leitor de ecrã.

Criar galeria local de desenvolvimento com tokens, componentes, exemplos de formulário, tabela, cartões e resultados fictícios. Não expor essa galeria nem dados de demonstração no ambiente operacional. Cada componente documenta variantes, propriedades, estados, comportamento móvel e acessibilidade.

Gate visual: só iniciar ecrãs de negócio depois de verificar Button, TextField, TextArea, Combobox, AsyncCombobox, DataTable, DataCardList, Dialog, Drawer, Toast, EmptyState, ErrorState, Skeleton e os layouts principais.
