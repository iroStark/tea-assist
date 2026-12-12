# Fundamentação e regras do TEA ASSIST

Versão de implementação: `referenciado-2026-10-v1` · Consulta das fontes: 2 de Outubro de 2026.

## 1. Natureza do protocolo

Este documento apresenta uma adaptação académica para organizar informação e verificar a coerência de uma sugestão. Não constitui um questionário clínico validado, uma reprodução de ADOS/ADI-R ou uma avaliação efectuada pelos autores citados. As fontes foram consultadas através das suas publicações; não houve consulta pessoal nem aprovação do TEA ASSIST por esses especialistas.

As perguntas de frequência são da autoria do projecto. A escala 0–4 conserva a opção da monografia e não recebe pontos de corte clínicos inventados. Os campos de apreciação clínica são separados dessas respostas.

## 2. Fundamentos publicados

O enquadramento diagnóstico divulgado pelo CDC a partir do DSM-5 exige três componentes sociais, pelo menos dois padrões comportamentais, história inicial, impacto relevante e apreciação diferencial. Os níveis de apoio são considerados nos domínios social e comportamental. A coexistência de deficiência intelectual não exclui, por si só, TEA. [CDC, 2025](https://www.cdc.gov/autism/hcp/diagnosis/index.html).

O NICE recomenda integrar história, observação e informações de diferentes contextos, apreciar diagnósticos diferenciais e condições coexistentes e não usar um instrumento isolado para concluir ou excluir autismo. Dúvidas ou informação incompleta exigem avaliação adicional. [NICE CG128, recomendações 1.3.5 e 1.5.5–1.5.15](https://www.nice.org.uk/guidance/cg128/chapter/Recommendations).

Susan L. Hyman, Susan E. Levy e Scott M. Myers, no relatório clínico da American Academy of Pediatrics, enquadram avaliação, condições coexistentes, apoio à família e intervenções orientadas às necessidades. O relatório de 2020 foi reafirmado em Outubro de 2025. [Hyman et al., 2020](https://doi.org/10.1542/peds.2019-3447).

Catherine Lord, Mayada Elsabbagh, Gillian Baird e Jeremy Veenstra-Vanderweele salientam a heterogeneidade do espectro e a importância de apoio individualizado ao longo do desenvolvimento. Essa perspectiva fundamenta a decisão de não gerar prognósticos rígidos apenas a partir de uma categoria. [Lord et al., 2018](https://doi.org/10.1016/S0140-6736(18)31129-2).

## 3. Correspondência conceptual

A síntese abaixo identifica conceitos; não transcreve um instrumento de avaliação.

| Referência | Informação organizada |
|---|---|
| A1 | Reciprocidade social |
| A2 | Comunicação não verbal |
| A3 | Relações e participação social |
| B1 | Padrões repetitivos |
| B2 | Rigidez e rotinas |
| B3 | Interesses restritos |
| B4 | Particularidades sensoriais |
| C | História de início no desenvolvimento |
| D | Impacto funcional |
| E | Apreciação diferencial relativa a deficiência intelectual/atraso global |

Fonte conceptual: [CDC, critérios DSM-5](https://www.cdc.gov/autism/hcp/diagnosis/index.html). O registo de E foi acrescentado na etapa de impacto/apreciação profissional; a navegação mantém os quatro grupos A–D da monografia.

## 4. Regras operacionais próprias do software

As decisões abaixo são escolhas conservadoras de implementação. Não devem ser atribuídas aos autores como um algoritmo que estes tenham publicado ou validado.

| ID | Regra implementada | Efeito |
|---|---|---|
| R01 | Somente uma conta profissional activa pode registar os campos `clin_*`. | Tentativas de alteração por outros perfis são recusadas no servidor. |
| R02 | As frequências 0–4 são armazenadas e resumidas por domínio. | A soma não activa critérios nem determina nível de apoio. |
| R03 | A apreciação requer confirmação e fundamentação textual. | A falta dessas informações produz `inconclusivo`. O mínimo técnico de 20 caracteres é uma validação de preenchimento, sem significado clínico. |
| R04 | Cada critério pode estar fundamentado, não fundamentado ou ainda não apreciado. | Desconhecido não se converte em ausência. |
| R05 | A compatibilidade exige A1–A3, pelo menos dois B, C, D, E e confirmação de fontes/contextos. | A IA não pode substituir essa combinação por uma soma ou inferência própria. |
| R06 | Os níveis de apoio A e B são registados separadamente pelo profissional. | Nunca são calculados a partir da frequência. |
| R07 | A conversão para o formato legado `leve/moderado/severo` só ocorre se os dois níveis profissionais coincidem. | Correspondência técnica 1→leve, 2→moderado, 3→severo. Não representa uma escala global validada. |
| R08 | Se os níveis diferem ou não foram apreciados, conservar os dois valores. | Usar `inconclusivo` na categoria global, mesmo quando existe perfil compatível. A justificação distingue essa situação da ausência de informação. |
| R09 | Critérios não sustentados, apreciação insuficiente ou condições não esclarecidas não geram exclusão automática. | O protocolo referenciado não atribui `sem_indicios` automaticamente; o valor continua legível no histórico legado. |
| R10 | O servidor calcula a categoria permitida e compara a resposta da IA. | Resposta divergente, incompleta ou fora do contrato é rejeitada. |
| R11 | `inconclusivo` exige confiança textual baixa. | Confiança não é percentagem, sensibilidade, especificidade ou probabilidade calibrada. |
| R12 | A saída identifica protocolo académico não validado e necessidade de avaliação presencial. | A IA organiza a fundamentação e tópicos de apoio; não produz diagnóstico definitivo nem prescrição. |

A verificação de coerência entre respostas livres e toda a narrativa não está garantida por estes testes. O profissional deve apreciar contradições entre fontes, contexto e observação. Critérios registados afirmativamente sem avaliação efectiva não se tornam válidos pelo preenchimento do formulário.

## 5. Fluxo implementado

1. Recolher dados e respostas de frequência, preservando fonte e contexto.
2. O profissional autorizado pode acrescentar apreciação dos critérios, fundamentação e apoio A/B.
3. O motor determinístico calcula a categoria permitida e explica informação em falta ou apoios distintos.
4. Se existir chave OpenRouter, enviar dados minimizados e decisão calculada para organização do texto.
5. Validar JSON, categoria, confiança e aviso antes da persistência.
6. Apresentar apreciação registada, níveis A/B e resultado; conservar a revisão humana e histórico.

Sem chave, a aplicação continua a gerar apenas um exemplo fictício identificado. Esse exemplo não executa interpretação clínica do caso. Com chave, o modo local é investigação académica; não se transforma em utilização clínica validada.

## 6. Texto proposto para acrescentar à monografia

> O TEA ASSIST incorpora um protocolo académico referenciado, com separação entre as respostas observacionais e a apreciação profissional. A estrutura conceptual considera os critérios divulgados pelo CDC a partir do DSM-5 e orientações do NICE, complementadas pelos trabalhos de Hyman, Levy e Myers (2020) e Lord et al. (2018). A frequência de comportamentos, registada na escala 0–4, tem utilização descritiva e não constitui um limiar diagnóstico. O software verifica a compatibilidade dos critérios apreciados por um profissional autorizado, conserva separadamente os níveis de apoio e admite uma saída inconclusiva quando a informação não permite uma categoria global. A inteligência artificial, integrada através do OpenRouter, organiza a fundamentação e as orientações, sujeitas a validação estrutural e supervisão humana. Esta adaptação não foi validada clinicamente; a avaliação da sua utilidade e concordância com especialistas constitui trabalho posterior.

## 7. Actualizações necessárias no texto original

- Acrescentar `inconclusivo` ao contrato JSON, fluxogramas e explicação dos resultados.
- Distinguir `referenciado` de `revisto/validado`; não declarar validação por consulta bibliográfica.
- Acrescentar a apreciação diferencial E e os níveis de apoio A/B separados.
- Documentar OpenRouter como intermediário de acesso ao modelo configurado, em vez de confundir intermediário e modelo.
- Registar que verificação, recuperação, convites e registo público por email estão temporariamente suspensos.
- Identificar os testes como técnicos; não usar os seus resultados como medida de precisão diagnóstica.

O ficheiro Word original não foi modificado nesta etapa.

## Referências

- Centers for Disease Control and Prevention. (2025, 8 Maio). *Clinical Testing and Diagnosis for Autism Spectrum Disorder*. https://www.cdc.gov/autism/hcp/diagnosis/index.html
- National Institute for Health and Care Excellence. (2011; recomendações com actualizações indicadas no documento). *Autism spectrum disorder in under 19s: recognition, referral and diagnosis* (CG128). https://www.nice.org.uk/guidance/cg128
- Hyman, S. L., Levy, S. E., & Myers, S. M. (2020). Identification, Evaluation, and Management of Children With Autism Spectrum Disorder. *Pediatrics, 145*(1), e20193447. https://doi.org/10.1542/peds.2019-3447
- Lord, C., Elsabbagh, M., Baird, G., & Veenstra-Vanderweele, J. (2018). Autism spectrum disorder. *The Lancet, 392*(10146), 508–520. https://doi.org/10.1016/S0140-6736(18)31129-2

## Análise exploratória e comparação profissional — 16 de Outubro de 2026

A versão `exploratorio-v3` separa a interpretação contextual gerada pela IA da aplicação das regras aos critérios profissionais registados. Para cuidadores, a IA descreve o padrão relatado, hipóteses a explorar, limites, prioridades, recomendações ligadas às respostas e perguntas para consulta. Uma classificação clínica inconclusiva não elimina esta análise. Não são calculadas probabilidades diagnósticas nem níveis de apoio a partir da escala de frequência.

O sistema apresenta uma transcrição determinística das respostas. Cada hipótese da IA referencia identificadores de respostas presentes, restringidos pelo schema e verificados no servidor. Isso assegura rastreabilidade, mas não demonstra que a interpretação seja clinicamente correcta. As referências CDC, NICE, Hyman et al. e Lord et al. orientam a análise; não validam o questionário académico.

São fornecidas à IA até três avaliações anteriores concluídas, da mesma criança e versão de questionário, excluindo resultados demonstrativos e retirando identificadores directos. Mudanças de relato não são tratadas automaticamente como evolução clínica ou efeito de intervenção.

O profissional com acesso à criança pode guardar comparação com a IA, comparação com as regras, avaliação própria e análises anteriores, e síntese/plano de acompanhamento. Cada revisão conserva autor e data, é guardada cifrada e não altera o resultado original. A revisão não constitui uma validação independente do instrumento. O relatório clínico inclui estes campos; os relatórios familiar e escolar conservam a restrição de detalhe profissional existente.

Resultados anteriores não são reescritos. A nova estrutura aplica-se a novas análises e permanece um protótipo académico não validado, sujeito a revisão especializada.

No ecrã de resultados, «Rever numa nova avaliação» cria um rascunho com as respostas observacionais anteriores, usando o contexto e a idade actuais do cadastro. O utilizador deve confirmar que continuam actuais. A apreciação e a confirmação profissional não são copiadas: o profissional regista uma nova apreciação sob a sua autoria. O resultado anterior mantém-se no histórico.
