# Estado da implementação — 2 de Outubro de 2026

## Actualização da configuração

Em 2 de Outubro foram acrescentados o protocolo referenciado, regras conservadoras com resultado inconclusivo, adaptador OpenRouter e suspensão de email. Ver [regras](../monografia/REGRAS-FUNDAMENTADAS.md) e [configuração](../operacao/OPENROUTER.md). As evidências abaixo descrevem a entrega inicial; foram acrescentados testes de critérios, resposta OpenRouter, protecção de campos clínicos e suspensão de email. Os testes estão em `tests/integration/referenced.test.ts` e nas jornadas de email/permissão.

Verificação adicional de 2 de Outubro: **13 testes automatizados, 5 jornadas Playwright, TypeScript e build passaram**. OpenRouter foi verificado com transporte simulado; não houve chamada real sem chave.

## Entrega local

O TEA ASSIST está implementado como aplicação web com React, Express, PostgreSQL e Sequelize. Tem persistência real, autenticação, controlo de acessos, avaliações, revisão profissional, fila, PDFs e componentes Hugeicons. A execução local está em modo demonstração, com dados fictícios e resultados fixos identificados.

**Não está publicado na Internet nem validado para uso clínico.** A integração real depende de protocolo revisto, credenciais, ensaios com fornecedores e condições institucionais. Não foram inventados resultados para o Capítulo III.

## Estado por fase

| Fase | Entrega realizada | Limite actual |
|---|---|---|
| F00 | Fonte identificada, contratos, decisões e questionário demonstrativo | Perguntas/regras clínicas por revisão |
| F01 | Estruturas web/API/pacotes, lockfile, TypeScript, Prettier, scripts, CI e inventário OpenAPI | Pipeline remoto não executado; inventário API não é SDK completo |
| F02 | Hugeicons, tokens, botões, campos, combobox local/assíncrono, tabela/cartões, modal e galeria | Não há componente Drawer autónomo; os fluxos usam modal e páginas |
| F03 | Navegação desktop/móvel, modelos, migração, cifragem, autorização, auditoria e fila PostgreSQL | Armazenamento privado local; adaptação a object storage não realizada |
| F04 | Contas, refresh, sessões, recuperação/verificação, vínculos, convites e consentimento | SMTP real e textos institucionais por configurar |
| F05 | Cadastro, edição, pesquisa, idade, perfil e gestão de acesso | Pesquisa descifra candidatos autorizados em memória; dimensionada para piloto |
| F06 | Oito etapas, escala 0–4, rascunho, revisão optimista, retoma e submissão idempotente | Não há persistência offline após fechar a janela |
| F07 | Adaptadores OpenAI/Claude, contrato JSON, minimização, regras configuráveis, orçamento e resultados | Chamadas reais e adequação clínica não verificadas |
| F08 | Revisões com autoria/data, histórico e evolução por versão | Estudo de concordância clínica por realizar |
| F09 | PDF por finalidade com evolução, painel, contas, auditoria, feedback e pedidos | Marcar pedido de eliminação como concluído não executa eliminação |
| F10 | Integração PostgreSQL, jornadas de navegador, larguras, axe, PDF e recuperação de backup | Leitor de ecrã, dispositivos físicos, carga e estudo de participantes por realizar |
| F11 | Scripts, Docker/Compose, administrador inicial, backup/restauro e manuais | Docker, alojamento, HTTPS externo, SMTP e produção não ensaiados |

## Evidência técnica executada

- Oito testes de integração contra uma base PostgreSQL temporária isolada: idade, zero/ausência, cifragem, acesso cruzado, revisão optimista, completude, submissão única, revisão humana, PDF privado, revogação de consentimento, origem e sessão revogada.
- Quatro jornadas Playwright: cadastro até PDF; painel a 320, 390, 768, 1024 e 1440 px, pesquisa por teclado e sessão após recarga; rascunho móvel com resposta recuperada após recarga; âmbito do cuidador e tratamento administrativo de feedback.
- Axe sem violações detectadas das regras A/AA seleccionadas no painel, no formulário móvel e no feedback administrativo em tablet. Isto não equivale a certificação WCAG nem cobre todos os ecrãs.
- Capturas inspeccionadas da biblioteca visual, painel desktop/móvel e formulário móvel.
- PDF A4 curto e documento de seis páginas com três avaliações fictícias e texto extenso; conteúdo e paginação inspeccionados. PDFs ficam cifrados no armazenamento do servidor; o ficheiro autorizado descarregado é um PDF normal.
- Backup cifrado recuperado numa base nova `tea_assist_restore_qa_*`; contagem conferida na recuperação. A base original não foi substituída. Não foi medida uma meta de recuperação em alojamento remoto.
- TypeScript e build web/API executados. Auditoria npm sem vulnerabilidades reportadas na verificação local.

Os testes executados usam dados fictícios. Não foram efectuadas chamadas pagas a fornecedores nem enviados emails a terceiros. As imagens e PDFs de QA ficam em `.var/qa`, fora do controlo de versões. O relatório é um registo de evidências técnicas, não um relatório de eficácia diagnóstica.

## Fidelidade à monografia

Fonte: `TFC_Dina_Lidoki_revisto.docx`.
SHA-256: `dea48a468d5550985a21f12f10450c6a9806b3f6894ca7216e6137d2468f7074`.

Foram preservados o nome TEA ASSIST, faixa de 5–10 anos, domínios A–D, escala 0–4, contrato de classificação/confiança, prognóstico, recomendações, supervisão profissional, histórico, PDF e tecnologias descritas. As extensões de segurança e persistência estão em `docs/decisoes/001-IMPLEMENTACAO.md`.

A lista integral de perguntas e as regras clínicas não estão fechadas na monografia. As propostas demonstrativas não são apresentadas como transcrição integral nem instrumento validado. A revisão necessária está em `PROTOCOLO-E-ESTUDO.md`.

## Para uso real

1. Aprovar o protocolo e documentar critérios executáveis, incluindo D e contradições.
2. Configurar fornecedores/modelos e verificar respostas reais com vinhetas fictícias.
3. Definir consentimento, retenção, responsabilidades e tratamento de pedidos.
4. Escolher alojamento e configurar HTTPS, base, armazenamento privado, SMTP, segredos e backups.
5. Ensaiar instalação, recuperação, carga e jornadas nesse ambiente.
6. Realizar estudo com profissionais/utilizadores e registar os resultados efectivos.
