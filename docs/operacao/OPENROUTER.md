# OpenRouter e suspensão temporária do email

## Configuração local preparada

Apenas falta preencher no `.env` privado:

```dotenv
OPENROUTER_API_KEY=colocar-a-chave-aqui
```

Já configurado:

```dotenv
AI_PROVIDER=openrouter
OPENROUTER_MODEL=openai/gpt-4.1-mini
AI_MODE=auto
PROTOCOL_PRESET=referenciado
EMAIL_ENABLED=false
```

Reiniciar API e worker para ambos lerem a chave. Se estiver a executar `npm run dev`, terminar esse comando e iniciá-lo novamente. A interface recebe apenas indicadores de configuração, nunca a chave. Não colocar chaves em variáveis `VITE_*` nem no código React.

Com `AI_MODE=auto`, chave ausente significa exemplo fictício; chave presente activa chamadas para análise académica local nas novas avaliações do protocolo referenciado. Falha ou falta de saldo no fornecedor não se converte silenciosamente num exemplo. Os trabalhos têm no máximo três tentativas; as recusas permanentes não são repetidas automaticamente. Avaliações antigas continuam no histórico. Rascunhos de uma versão anterior exigem nova avaliação.

O modo de demonstração das contas (`DEMO_MODE`) é independente da presença de chave. A sua manutenção no ambiente local não autoriza uso clínico. Em produção, o protocolo referenciado sem revisão não é activado para análise.

## Transporte

Endpoint: `https://openrouter.ai/api/v1/chat/completions`. Autenticação Bearer exclusivamente no servidor. Modelo padrão configurável: `openai/gpt-4.1-mini`, verificado no catálogo público; não foi avaliada a sua adequação clínica. Saldo e autorização da conta são necessários.

A resposta é pedida com JSON Schema estrito e validada novamente por Zod. O modelo não pode alterar a categoria calculada pelo servidor. Usam-se `require_parameters=true`, `data_collection=deny` e `zdr=true`. Se não houver fornecedor compatível com esses filtros, o pedido falha; os filtros não são retirados automaticamente. Estas opções dependem das políticas e disponibilidade dos fornecedores, não são garantia de anonimato. [Saídas estruturadas](https://openrouter.ai/docs/guides/features/structured-outputs), [encaminhamento e privacidade](https://openrouter.ai/docs/guides/routing/provider-selection), [modelo configurado](https://openrouter.ai/openai/gpt-4.1-mini).

A chave real ainda não foi fornecida. Os testes utilizaram respostas simuladas e verificaram contrato, endpoint, parâmetros, erro de saldo, conteúdo inválido e resposta truncada. Nenhuma chamada paga foi realizada.

## Email suspenso

`EMAIL_ENABLED=false` desactiva no servidor e na interface:

- Registo público dependente de verificação de email.
- Recuperação e redefinição por token recebido por email.
- Verificação de email.
- Criação e aceitação de convites por email.

Login das contas existentes, alteração de palavra-passe com sessão autenticada, consentimentos, revogação de acesso, avaliações, PDFs e feedback interno continuam disponíveis. O feedback é guardado na base de dados, sem envio de mensagem externa.

As rotas suspensas devolvem `503 / EMAIL_DISABLED`, sem criar tokens, convites ou ficheiros de email. Quando chegar a altura, configurar SMTP e activar `EMAIL_ENABLED=true`; não é necessário reconstruir os fluxos.

## Publicação

A publicação permanece adiada, conforme solicitado. Não foi criado alojamento, domínio nem envio real de mensagens.
