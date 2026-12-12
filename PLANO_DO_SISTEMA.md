# Plano de implementação do TEA ASSIST

Versão 1.1 · 1 de Outubro de 2026 · Estado: implementação local disponível em demonstração; integração clínica real e publicação pendentes.

Ver [estado e evidências da implementação](docs/validacao/IMPLEMENTACAO.md) e [manual do utilizador](docs/operacao/MANUAL-DO-UTILIZADOR.md).

## Objectivo

Construir o TEA ASSIST como aplicação web para apoio ao diagnóstico e prognóstico de crianças dos 5 aos 10 anos, com apresentação própria de aplicação móvel em telemóveis e tablets. Implementar primeiro as estruturas técnicas, os contratos e o sistema visual; construir depois os módulos sobre essas estruturas.

A referência funcional é a monografia de Dina Diakiesse Josefina Lidoki, `TFC_Dina_Lidoki_revisto.docx`, sobretudo as secções 2.2–2.5, a Tabela 2, os seis diagramas e o Apêndice A. O documento original não faz parte deste repositório.

Este plano distingue três origens: **M**, requisito expresso na monografia; **U**, requisito do utilizador; **D**, decisão de implementação que concretiza os anteriores. As decisões D não são apresentadas como afirmações da monografia. Lacunas do questionário ficam identificadas e não serão preenchidas com limiares clínicos inventados.

## Como utilizar este plano

| Documento | Conteúdo |
|---|---|
| [Sistema visual](docs/01-SISTEMA-VISUAL.md) | Identidade, Hugeicons, botões, campos, comboboxes, tabelas, navegação e responsividade |
| [Arquitectura e contratos](docs/02-ARQUITECTURA-E-CONTRATOS.md) | Pastas, tecnologias, dados, permissões, API, IA, segurança e operação |
| [Módulos e fluxos](docs/03-MODULOS-E-FLUXOS.md) | Ecrãs, campos, acções, estados, avaliação, resultados e relatórios |
| [Execução e verificação](docs/04-EXECUCAO-E-VERIFICACAO.md) | Fases, dependências, entregáveis, testes, publicação e critérios de conclusão |
| [Correspondência com a monografia](docs/05-CORRESPONDENCIA-E-DECISOES.md) | Rastreabilidade, diferenças corrigidas, lacunas e decisões pendentes |

## Decisões principais

1. **M:** nome TEA ASSIST; resultados apresentados como classificações estimadas e recomendações de apoio.
2. **M:** React, Node.js, Express, PostgreSQL, Sequelize, JWT, bcrypt e integração com OpenAI e Claude.
3. **U:** Hugeicons como biblioteca de ícones; identidade própria; componentes uniformes; campos com ícones, ajuda e placeholders.
4. **U:** todas as listas de selecção serão comboboxes com pesquisa, incluindo filtros, perfis, crianças, ordenação e quantidade por página.
5. **U:** tabelas personalizadas com apresentação consistente e equivalente móvel em cartões.
6. **U:** construir as estruturas antes dos módulos; nenhum ecrã de negócio deverá criar a sua própria versão de botão, campo, select ou tabela.
7. **M:** quatro domínios A–D e escala de frequência 0–4; respostas desconhecidas não equivalem a zero.
8. **M:** justificações por domínio, prognóstico, recomendações clínicas, escolares e familiares, revisão profissional e PDF.
9. **D:** TypeScript nas aplicações e contratos partilhados; monólito modular com processo separado para trabalhos de IA e PDF.
10. **D:** primeira entrega demonstrável com dados fictícios identificados; resultados simulados nunca serão confundidos com chamadas reais à IA.

## Âmbito da primeira versão completa

Contas e sessões; perfis e vínculos de acesso; consentimentos; cadastro de crianças; avaliação por etapas; validação e preparação de dados; análise por LLM; explicações; revisão profissional; histórico e gráficos; relatórios PDF; painel; gestão administrativa; auditoria; feedback; tratamento de pedidos sobre dados pessoais; suporte a interrupções de rede; documentação de instalação e operação.

As estatísticas do painel derivam dos dados existentes e do acesso de cada utilizador. A confiança baixa/média/alta da IA não será apresentada como percentagem de exactidão. Métricas de avaliação científica só aparecem quando houver dados recolhidos e método documentado.

O sistema não inclui nesta versão pagamentos, videochamadas, agenda clínica, aplicação nativa de loja, treino de um modelo próprio ou diagnósticos definitivos. A instalação no ecrã inicial por PWA pode ser acrescentada como melhoria posterior; a experiência móvel completa funciona no navegador.

## Ordem obrigatória de construção

```mermaid
flowchart TD
  A[Requisitos e decisões documentadas] --> B[Estrutura do projecto e contratos]
  B --> C[Tokens e componentes visuais]
  C --> D[Layouts e modelos de página]
  B --> E[Base de dados e serviços comuns]
  D --> F[Autenticação e permissões]
  E --> F
  F --> G[Crianças e consentimentos]
  G --> H[Avaliações e rascunhos]
  H --> I[IA e validação de resultados]
  I --> J[Revisão profissional e histórico]
  J --> K[Relatórios e painel]
  K --> L[Testes integrados e validação com utilizadores]
  L --> M[Publicação e entrega]
```

Antes de começar as páginas de negócio, a galeria de componentes deve demonstrar os estados normais, vazios, com erro, desactivados e em carregamento, nas dimensões de computador, tablet e telemóvel. O backend deve dispor de migrações, validação, tratamento uniforme de erros e regras de acesso.

## Direcção visual

Interface clara, com fundo cinzento muito suave, superfícies brancas, verde petróleo como cor principal e tipografia de sistema. Títulos legíveis, bordas discretas, cantos arredondados e espaço suficiente entre elementos. Os resultados usam texto, ícone e cor; não existe indicação clínica dependente apenas de cor.

No computador, menu lateral. No telemóvel e tablet, navegação inferior com **Início, Crianças, Avaliações e Mais**. Relatórios, conta, ajuda e funções administrativas ficam acessíveis em Mais. A avaliação tem cabeçalho de progresso e barra própria de acções para evitar duas barras inferiores concorrentes.

## Perfis

- **Cuidador:** crianças vinculadas, consentimentos quando representante legal, avaliações, resultados e relatórios permitidos.
- **Educador:** crianças às quais recebeu acesso, contribuição contextual e avaliações; exportação conforme permissão atribuída.
- **Profissional:** crianças autorizadas, avaliações, resultados, revisão profissional e relatórios.
- **Administrador:** gestão de contas, acessos, configurações e auditoria. O perfil administrativo não concede automaticamente acesso ao conteúdo clínico de todas as crianças.

A matriz detalhada encontra-se no documento de arquitectura. As permissões serão verificadas em cada pedido ao servidor.

## Critérios globais de conclusão

- RF01–RF08 e RNF01–RNF05 têm implementação e evidência de verificação identificadas.
- Os mesmos componentes e padrões são utilizados em todos os ecrãs.
- Todo select tem pesquisa e funciona por toque e teclado.
- Avaliações incompletas, falhas de rede e erros da IA não produzem resultados clínicos fictícios.
- Vínculos e perfis impedem acesso cruzado indevido, incluindo PDF, pesquisas e estatísticas.
- A avaliação mantém a versão do questionário, a idade na data da avaliação e as versões das regras e do prompt utilizadas.
- O resultado validado contém os campos do Apêndice A e pode receber revisão humana rastreável.
- PDF e gráficos correspondem aos dados guardados, sem métricas inventadas.
- Funcionamento verificado nos tamanhos definidos; formulários preservados durante interrupções previstas.
- Migração de base de dados, cópia de segurança e recuperação são ensaiadas antes da entrega operacional.
- O questionário e as regras operacionais têm revisão documentada antes da utilização com dados reais.

## Dependências que não impedem iniciar as estruturas

É possível construir o projecto, os componentes, os contratos, as permissões e os fluxos demonstrativos imediatamente. Para activar a análise real e concluir a entrega operacional serão necessários: questionário e regras revistos, credenciais dos fornecedores de IA, configuração de envio de email, destino de alojamento, armazenamento privado dos PDFs e política de retenção de dados. Estas dependências têm pontos de resolução definidos na fase correspondente; não exigem repetir o planeamento nem suspender o trabalho independente.

Este plano é o ponto de entrada da implementação. O progresso será registado no documento de execução com evidências e sem marcar como concluído o que ainda estiver apenas desenhado.
