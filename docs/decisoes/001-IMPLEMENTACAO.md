# Decisões concretizadas na implementação

## Armazenamento cifrado

As entidades da monografia foram preservadas. Para não manter identificação e narrativas em texto simples, campos clínicos relacionados são guardados em envelopes JSONB cifrados com AES-256-GCM (`dados`, `respostas`, `observacoes`, `contexto_snapshot`). Os DTOs públicos continuam a ter nome, nascimento, sexo, escola, classe, contexto e historial. Enums, IDs e pontuações descritivas permanecem estruturados para consultas autorizadas. Os modelos são a referência física; esta adaptação deverá ser reflectida na Tabela 2 quando a monografia documentar a implementação final.

## Questionário

As perguntas demonstrativas concretizam os domínios para verificar a interface, mas não preenchem a falta de um questionário revisto. O resultado demonstrativo é uma fixture explicitamente identificada, sem cálculo clínico. A API real exige um protocolo com estado de revisão, proveniência e regras executáveis.

## Dependências

O projecto fixa versões no lockfile. Sequelize v6 mantém a arquitectura da monografia. A dependência transitiva `uuid` foi substituída por versão 11.1.1 através de override compatível com CommonJS, removendo a vulnerabilidade detectada pelo audit. A integração com PostgreSQL e geração de IDs é verificada pelos testes.

## Forma de trabalho

Os componentes e a galeria foram criados antes dos ecrãs de negócio e inspeccionados no navegador. As funcionalidades usam a mesma biblioteca. Os campos de formulário são controlados por React e validados por schemas no servidor; React Hook Form permanece uma dependência disponível, mas a primeira implementação usa estado explícito para simplificar a fila de gravação e evitar reenvios concorrentes.

## Limites verificados separadamente

Testes de integração validam comportamento do software. Testes com especialistas e participantes são uma actividade separada, ainda por realizar. A publicação não ocorreu: o destino de alojamento e as credenciais não foram fornecidos.
