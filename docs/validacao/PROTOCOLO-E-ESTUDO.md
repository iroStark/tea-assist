# Protocolo e estudo académico

## Estado

O conteúdo `demonstracao-1` serve exclusivamente para verificar o software. Não foi validado clinicamente, e as respostas não originam classificação clínica no modo demonstração. O resultado nesse modo é um exemplo fixo. O ficheiro Word não foi alterado.

## Revisão necessária antes de activar análise real

O responsável clínico/académico deve fornecer e assinar uma versão do protocolo contendo:

- Fonte de cada pergunta, domínio A–D, redacção, tipo de resposta e necessidade de adaptação cultural/linguística.
- Lista de opções, tratamento de desconhecidos, obrigatoriedade e direcção dos itens.
- Regras explícitas de evidência A/B/C e correspondência do impacto/apoio D com classificações.
- Combinações contraditórias que exigem correcção ou recolha adicional; nenhuma lista pode ser deduzida apenas pela programação.
- Fórmula descritiva das pontuações e critérios para comparar versões.
- Limites de uso, consentimento institucional, supervisão e encaminhamento.

O schema executável fica em `apps/api/src/integrations/protocol.ts`. Exige `status: revisto`, `source`, `reviewedBy`, `reviewedAt`, `version`, `questions` e `rules`. O sistema valida referências entre regras e perguntas, opções, duplicados, direcção inversa A/B, correspondência D e contradições configuradas. A presença desses campos não prova uma revisão: a evidência assinada deve ser conservada pela instituição.

As regras A e B exigem que todos os itens configurados atinjam o mínimo revisto, após inversão se aplicável. C compara uma opção contextual. D usa uma tabela de correspondência de opções para classificações. Se o protocolo aprovado exigir outra lógica, deve-se alterar e testar o motor antes da activação. Estes controlos rejeitam algumas incompatibilidades; não demonstram correcção clínica da narrativa gerada.

A configuração real requer `PROTOCOL_PATH`, `DEMO_MODE=false`, modelo e chave de fornecedor no servidor. Uma base demonstrativa deve permanecer separada da base de utilização real.

## Plano de usabilidade, sem resultados fabricados

1. Obter autorização institucional, consentimento dos participantes e responsáveis pelo estudo.
2. Recrutar representantes dos perfis de cuidador, educador e profissional; registar critérios de inclusão e dimensão da amostra efectivamente disponível.
3. Usar vinhetas fictícias aprovadas. Entregar tarefas equivalentes: entrar, cadastrar, preencher, retomar, consultar histórico, rever e emitir relatório.
4. Ensaiar computador, telefone e tablet com identificação do dispositivo, navegador e condições de rede.
5. Recolher conclusão da tarefa, tempo, erros, ajuda necessária e comentários. Recolher satisfação com instrumento definido antes da sessão.
6. Classificar problemas por gravidade e evidência observada, corrigir e repetir as tarefas afectadas.

Registo por tarefa: código do participante, perfil, dispositivo, tarefa, início/fim, conclusão, número de erros, ajuda, observações e versão da aplicação. Guardar a chave de identificação dos participantes separadamente.

## Comparação com especialistas

Definir previamente casos, critérios de referência e avaliação independente por profissionais. Comparar classificações e fundamentações com a referência, explicando desacordos e dados insuficientes. Reportar numeradores, denominadores, incerteza e limitações. Não transformar confiança textual da IA numa probabilidade medida.

O Capítulo III da monografia só deve receber resultados depois da recolha e análise efectivas. Os testes de software em `tests/` não substituem este estudo.
