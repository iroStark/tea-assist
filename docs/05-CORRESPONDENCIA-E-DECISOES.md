# Correspondência com a monografia e decisões

## Fonte e alcance

Fonte: `TFC_Dina_Lidoki_revisto.docx`, consultada em 1 de Outubro de 2026, incluindo o Capítulo II, a Tabela 2, os seis diagramas e o Apêndice A. O plano usa secções e figuras como localizadores; não atribui números de página não verificados.

O ficheiro descreve funcionalidades no passado, mas a pasta estava inicialmente sem código e o Capítulo III apresenta títulos sem resultados preenchidos. Assim, a redacção do documento não constitui prova de implementação nem de validação já realizada.

Consultar [evidências e limites](validacao/IMPLEMENTACAO.md).

## Matriz de requisitos

| ID | Origem | Requisito | Execução | Evidência prevista | Estado |
|---|---|---|---|---|---|
| RF01 | §2.3.1 | Registo de utilizadores | F04 / M01 | Fluxos de conta e matriz de acesso | Implementado localmente; ver evidências |
| RF02 | §2.3.1 | Crianças com dados clínicos/escolares | F05 / M03 | CRUD persistente e validado | Implementado localmente; ver evidências |
| RF03 | §2.3.1 | Formulário baseado nos domínios descritos | F06 / M05 | Questionário versionado e revisão | Parcial: demonstração implementada; protocolo/IA real por validar |
| RF04 | §2.3.1 | Análise via API de IA | F07 | Integração real com dados fictícios | Parcial: demonstração implementada; protocolo/IA real por validar |
| RF05 | §2.3.1 | Classificação e prognóstico personalizados | F07 / M06 | JSON validado e apresentação | Parcial: demonstração implementada; protocolo/IA real por validar |
| RF06 | §2.3.1 | Histórico por criança | F08 / M08 | Linha temporal persistente | Implementado localmente; ver evidências |
| RF07 | §2.3.1 | Relatórios com evolução | F09 / M09 | PDF conferido com avaliações | Implementado localmente; ver evidências |
| RF08 | §2.3.1 | Concordância profissional | F08 / M07 | Autor, data e revisão guardados | Implementado localmente; ver evidências |
| RNF01 | §2.3.1 | Interface adaptada a computador/telemóvel | F02–F03 | Verificação responsiva | Implementado localmente; ver evidências |
| RNF02 | §2.3.1 | Baixa conectividade | F06–F07 | Autosave, retoma e fila | Autosave e fila; sem armazenamento offline persistente |
| RNF03 | §2.3.1 | Cifragem e autenticação segura | F03–F04, F10 | Testes de sessão, acesso e cifragem | Implementado localmente; ver evidências |
| RNF04 | §2.3.1 | Backend modular REST | F01–F03 | Contratos e estrutura | Implementado localmente; ver evidências |
| RNF05 | §2.3.1 | Explicabilidade e supervisão | F07–F08 | Justificações A–D e revisão | Parcial: demonstração implementada; protocolo/IA real por validar |
| M09 | §2.2.2 e Apêndice A | Escala 0–4 e domínios A–D | F06 | Schemas e testes | Implementado localmente; ver evidências |
| M10 | §2.2.3–2.2.5 | Prompt, preparação e validação | F07 | Versões e testes de falha | Parcial: demonstração implementada; protocolo/IA real por validar |
| M11 | Tabela 2 e Figura 3 | Entidades e relações | F03 | Migrações e constraints | Implementado localmente; ver evidências |
| M12 | §2.3.4–2.3.5 e Figura 4 | React/Express/PostgreSQL/Sequelize | F01–F03 | Dependências e integração | Implementado localmente; ver evidências |
| M13 | §2.5 | Consentimento, auditoria, backup e privacidade | F04, F10–F11 | Consentimentos, logs e ensaio de recuperação | Fluxos e backup local; condições institucionais pendentes |
| U01 | Pedido do utilizador | Hugeicons uniformes | F02 | AppIcon e catálogo | Implementado localmente; ver evidências |
| U02 | Pedido do utilizador | Botões próprios, campos com ícones, ajuda e placeholders | F02 | Galeria e formulários | Implementado localmente; ver evidências |
| U03 | Pedido do utilizador | Combobox pesquisável em todo select | F02 e todos os módulos | Auditoria de controlos | Implementado localmente; ver evidências |
| U04 | Pedido do utilizador | Tabelas personalizadas e consistentes | F02 / F05–F09 | Tabelas e cartões | Implementado localmente; ver evidências |
| U05 | Pedido do utilizador | Visual móvel em telefone e tablet | F03 e F10 | Testes por largura/toque/orientação | Implementado localmente; ver evidências |
| U06 | Pedido do utilizador | Estruturas antes da construção funcional | F01–F03 | Gate de componentes/layouts | Implementado localmente; ver evidências |

## Ajustes à descrição inicial do sistema

| Descrição inicial | Decisão para alinhar |
|---|---|
| TEA Diagnóstico | TEA ASSIST |
| Escala 1–5 | Escala 0–4, sem migração aritmética automática de itens não equivalentes |
| Social/comunicação/sensorial/cognitivo como estrutura principal | A–D, incluindo início precoce e impacto funcional |
| `sem_tea` e desenvolvimento típico | `sem_indicios` e Sem indícios de TEA |
| Confiança sem formato | baixa/média/alta, sem percentagens |
| Textos de prognóstico fixos por nível | Conteúdo individual contextualizado e validado |
| InvokeLLM genérico | Adaptadores de fornecedor no backend, preparação, contrato e validação |
| Guardar apenas depois de apresentar | Avaliação persistida antes da IA; resultado guardado antes de apresentar |
| Apenas histórico de resultados | Histórico, evolução comparável e revisão profissional |
| Exportação JSON como relatório | PDF individual com uma ou mais avaliações |
| Ausência de perfis explícitos | Cuidador, educador, profissional e administrador com vínculos |

## Decisões já tomadas para implementar

| ID | Decisão | Motivo e consequência |
|---|---|---|
| D01 | Monólito modular com worker | Mantém arquitectura simples e permite trabalhos demorados recuperáveis |
| D02 | TypeScript e contratos partilhados | Reduz divergência entre formulários, API e JSONB |
| D03 | Biblioteca visual antes dos ecrãs | Cumpre o pedido de uniformidade e evita componentes duplicados |
| D04 | Pacote gratuito Hugeicons | Cumpre iconografia sem exigir aquisição de licença Pro |
| D05 | Navegação inferior em tablet | Concretiza explicitamente o pedido do utilizador |
| D06 | Critérios clínicos versionados | Permite rastrear resultados e comparar avaliações correctamente |
| D07 | Dados insuficientes bloqueiam análise | Evita confundir ausência de informação com ausência de indícios |
| D08 | Administrador sem acesso clínico global automático | Concretiza minimização e segregação de permissões |
| D09 | Autosave no servidor e recuperação em memória | Suporta interrupções sem persistir dados sensíveis num dispositivo partilhado |
| D10 | Um resultado imutável por avaliação | Respeita relação da monografia; correcções ficam rastreáveis |
| D11 | Tabelas adicionais de sessão/consentimento/revisão/trabalho | Concretizam requisitos que a tabela académica não detalha |
| D12 | Publicação de questionários e prompts por versão revista | Evita alterações silenciosas que invalidem o histórico |

## Lacunas que precisam de resolução no momento indicado

| ID | Lacuna | Tratamento proposto | Momento limite |
|---|---|---|---|
| L01 | Não existe lista integral de perguntas | Elaborar catálogo A–D, fonte e linguagem; revisão pelo responsável clínico/académico | Antes de activar questionário real em F06 |
| L02 | “Evidência” A/B/C não tem regra executável completa | Formalizar regras e exemplos positivos/negativos com revisão; não criar limiares por palpite | Antes de F07 real |
| L03 | Escala de frequência versus história de início | Preservar frequência nos itens apropriados e documentar campos contextuais para C | Fecho do questionário |
| L04 | Dados desconhecidos/insuficientes não definidos | Manter resposta distinta; bloquear conclusão até obter mínimos; justificar como decisão de implementação | Fecho dos contratos clínicos |
| L05 | Pontuações por domínio sem fórmula detalhada | Definir direcção, itens inversos, agregação e denominadores; não usar soma como diagnóstico | Antes dos gráficos/IA reais |
| L06 | Perfis sem permissões completas | Adoptar matriz inicial documentada e confirmar responsabilidades institucionais | Antes de conceder acessos reais |
| L07 | Consentimento sem texto, retenção ou processo de verificação | Preparar documentos e fluxo com instituição responsável | Antes de dados reais |
| L08 | Modelos, fornecedores e credenciais não configurados | Configuração por ambiente, orçamento, tratamento de dados e testes fictícios | F07/F11 |
| L09 | “Anonimização” descrita por remoção de nomes | Implementar minimização e pseudonimização, documentando a limitação técnica | F07 |
| L10 | Cifragem chamada de bcrypt no texto | bcrypt protege palavras-passe por hash; cifragem de dados é mecanismo separado | F03–F04 |
| L11 | Gráficos sem medida de evolução especificada | Pontuações descritivas por domínio e versões comparáveis; categorias separadas | F08 |
| L12 | Testes com utilizadores narrados sem resultados apresentados | Recolher dados efectivos, guardar protocolo e relatar apenas medições realizadas | Estudo académico |
| L13 | Faixa etária sem regra exacta dos aniversários | Proposta: [5.º aniversário, 11.º aniversário), com histórico consultável | Fecho do protocolo |
| L14 | Alojamento e políticas de recuperação indefinidos | Escolher ambiente, medir custos e ensaiar recuperação | F11 |

O plano continua executável enquanto estas decisões são tratadas nos seus pontos de dependência. Nenhuma lacuna autoriza apresentar como clinicamente validado um comportamento escolhido apenas pela implementação.

## Alterações da monografia a considerar após a implementação

Manter o sistema alinhado com os requisitos existentes e registar no texto académico apenas o que efectivamente se concretizar. Acrescentar, quando revistos, o questionário completo, regras operacionais, matriz de acesso, medidas de segurança, extensão das tabelas e limites de conectividade. Preencher o Capítulo III a partir de resultados reais do estudo.

O plano não altera automaticamente o Word. As extensões técnicas, os resultados de testes e as decisões clínicas devem poder ser rastreados até às versões utilizadas na implementação e na demonstração final.

## Referências técnicas consultadas

- [Hugeicons para React](https://hugeicons.com/docs/integrations/react/quick-start): integração de ícones e pacote gratuito.
- [WAI-ARIA Combobox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/): comportamento e semântica do controlo pesquisável.

Os restantes valores de design, estruturas, fases, metas de desempenho e decisões operacionais são propostas específicas deste projecto, não transcrições dessas referências.
