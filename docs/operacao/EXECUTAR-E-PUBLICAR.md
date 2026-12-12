# Executar e publicar o TEA ASSIST

## Desenvolvimento e demonstração

O modo local utiliza PostgreSQL real e dados fictícios. Execute os comandos do README. Os serviços escutam apenas na máquina local durante desenvolvimento. Utilize `localhost` no navegador, conforme `APP_ORIGIN`.

As chaves geradas em `.env` devem ser preservadas: perder `ENCRYPTION_KEY` torna os dados e PDFs cifrados irrecuperáveis. Não incluir esse ficheiro em Git, logs ou pacotes de entrega. O directório `.var` contém ficheiros privados de desenvolvimento e não pertence à pasta pública.

## Configuração local actual

OpenRouter e protocolo referenciado estão preparados para investigação académica local, conforme [OPENROUTER.md](OPENROUTER.md). Basta preencher a chave e reiniciar API/worker. O email está desactivado e a publicação foi adiada. Os passos seguintes referem-se à futura activação clínica/produção.

## Configurar a análise clínica em produção

1. Concluir a revisão clínica/académica das perguntas, tipos de resposta, direcção e regras de evidência.
2. Criar ficheiro de protocolo com status `revisto`, identificador de versão, fonte, responsável e data da revisão, perguntas e regras executáveis. O formato é validado em `apps/api/src/integrations/protocol.ts`.
3. Definir `PROTOCOL_PATH` para o ficheiro revisto e `DEMO_MODE=false` num ambiente separado com base própria.
4. Configurar `AI_PROVIDER`, a chave e o modelo explicitamente escolhido do fornecedor. Os modelos não são presumidos nem descobertos automaticamente com credenciais do utilizador.
5. Verificar chamadas reais com vinhetas fictícias, comportamento de erro e compatibilidade do modelo com o formato JSON.
6. Definir tratamento, retenção e condições institucionais para dados enviados aos fornecedores. Remover identificadores é pseudonimização, não garantia de anonimato absoluto.

Nunca mudar uma base com demonstrações para produção sem separar os registos fictícios. Não existe passagem silenciosa de erro de fornecedor para resultado demonstrativo: o modo é explícito por ambiente.

## Publicação

A publicação externa ainda depende do alojamento e domínio concretos. O repositório inclui Dockerfile e composição como ponto de instalação; não foram executados em Docker nesta máquina.

- Definir HTTPS num proxy ou plataforma de alojamento, origem única e volume privado para PDFs.
- Executar PostgreSQL numa rede privada. Configurar TLS e certificados conforme o serviço; a API exige validação de certificado no modo produção por defeito.
- Definir `NODE_ENV=production`, `DEMO_MODE=false`, segredos aleatórios próprios, `APP_ORIGIN` público e SMTP.
- Criar conta administrativa por procedimento de instalação controlado; não reutilizar a conta de demonstração.
- Executar migrações como etapa de release, depois iniciar API e worker.
- Verificar `/api/health`, login, recuperação de conta, gravação, fila e download privado.
- Em caso de actualização, preservar chaves e backups e verificar compatibilidade da migração antes de substituir o código.

A composição fornecida requer adaptar `DATABASE_URL` ao serviço `db`; O Compose define `DATABASE_SSL=disable` apenas para a rede privada entre os serviços. Para PostgreSQL remoto, usar `DATABASE_SSL=verify` e certificados válidos. A configuração não deve desactivar verificação de certificados em bases remotas por conveniência.

## Emails e convites

Com SMTP configurado, recuperação, verificação e convites usam o transporte SMTP. Sem SMTP, no desenvolvimento, as mensagens são gravadas como ficheiros privados em `.var/outbox`; abrir a ligação que consta no ficheiro para verificar o fluxo. Tokens têm validade e uso único. Não copiar os ficheiros para documentação pública.

## Recuperação e retenção

Usar `scripts/backup.mjs` para produzir um pacote cifrado de base e PDFs, ou backups cifrados geridos pelo alojamento. Guardar separadamente a chave de cifragem da aplicação e a palavra-passe do backup. Ensaiar recuperação em base isolada com `scripts/restore.mjs`.

A frequência, retenção e responsáveis devem ser definidos pela instituição antes de dados reais. As metas de RPO/RTO do plano são objectivos até serem medidas no alojamento escolhido.

Pedidos de eliminação são registados e acompanhados na interface administrativa. Marcar um pedido como concluído não elimina dados: o responsável deve executar a operação, incluindo derivados e política de backups, e documentar a evidência. O procedimento deve considerar obrigações de conservação aplicáveis; não há eliminação automática por palpite.

## Monitorização

Logs de processo contêm tipo de erro, identificador de pedido/trabalho e código técnico, sem narrativas clínicas ou chaves. A auditoria funcional fica na tabela `logs`. Configurar alertas externos para indisponibilidade, erros consecutivos, espaço em disco, crescimento da fila e custo dos fornecedores.

O worker retoma trabalhos pendentes e leases expirados. Um resultado aceite é único por avaliação. O orçamento de chamadas é limitado por trabalho, incluindo tentativas anteriores; reiniciar o processo não repõe esse orçamento.

## Administrador inicial e comandos de recuperação

Para criar um administrador, definir `ADMIN_EMAIL`, `ADMIN_NAME` e `ADMIN_PASSWORD` no ambiente do processo e executar `npm run admin:create`. Usar palavra-passe de pelo menos 12 caracteres e apagar essas variáveis da sessão depois da criação. O comando recusa uma conta já existente; não altera contas sem indicação.

Para backup: definir `BACKUP_PASSWORD` com pelo menos 16 caracteres e executar `npm run backup -- caminho/do/backup.enc`. A configuração `.env` fornece a ligação à base e o directório de relatórios. O pacote inclui base e PDFs cifrados, mas não inclui as chaves de `.env`; guardar essas chaves separadamente.

Para ensaiar restauro: definir `BACKUP_PASSWORD` e `RESTORE_DATABASE_URL` para uma base nova cujo nome comece por `tea_assist_restore_`, depois executar `npm run restore -- caminho/do/backup.enc`. O comando cria essa base e recusa sobrepor uma base existente. Os PDFs são copiados para `.var/restores/NOME/reports`, e os caminhos no banco restaurado são actualizados. A promoção desse ambiente restaurado exige configurar a aplicação com a base, armazenamento e `ENCRYPTION_KEY` originais.
