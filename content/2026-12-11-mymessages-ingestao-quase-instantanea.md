---
language: pt
stream: posts
title: "Ingestão Quase Instantânea: WhatsApp e Telegram no Mesmo Cofre SQLite"
slug: mymessages-ingestao-quase-instantanea
date: 2026-12-11
translates: posts-mymessages-instant-ingestion
extra:
  image: static/posts/mymessages-ingestion/webui.png
tags: rust, sqlite, whatsapp, telegram, mcp, webhooks, homelab
description: Como o mymessages captura WhatsApp pelo waxum e Telegram pelo telegram-mcp - webhook e consulta periódica limitada, ingestão idempotente, mídia compartilhada e metadados de captura pesquisáveis.
---

O [homelab](/posts-homelab-do-dragonboard-ao-motog8power.html) agora roda duas pontes de mensagens num celular rooteado: o **waxum** para o WhatsApp e o **telegram-mcp** para o Telegram. É assim que o [mymessages](/projects-mymessages-pt.html) transforma os dois num único cofre SQLite pesquisável - quase em tempo real e sem guardar a mesma mensagem duas vezes.

![interface do mymessages com busca facetada](/static/posts/mymessages-ingestion/webui.png)

## Duas pontes, um único fluxo

O waxum é um gateway REST em Rust: sessões, mensagens, mídia e webhooks atrás de um token. O telegram-mcp é um servidor MCP: a mesma conta do Telegram exposta como ferramentas JSON-RPC sobre HTTP. Os protocolos não têm nada em comum, então cada um ganha um adaptador fino cuja única função é transformar o payload num `CanonicalMessage` - origem, conta, conversa, remetente, data, texto, anexos, JSON bruto - e entregá-lo ao `StoragePipeline` compartilhado.

Daí em diante tudo é igual: os anexos vão para a árvore de backup do celular, a mensagem entra no SQLite (FTS5 + vetores opcionais), e a interface web, a API REST e o servidor MCP leem as mesmas linhas.

## Webhook primeiro, consulta periódica como rede de segurança

O waxum sabe empurrar eventos: ao subir, o mymessages consulta os webhooks de cada sessão e registra `http://<cofre>/v1/webhook/waxum` quando ele não existe. Uma mensagem recebida chega ao cofre quase na hora:

```
WARN mymessages::api::timing: SLOW API POST /v1/webhook/waxum -> 200 in 1845ms
```

A consulta periódica continua necessária por dois motivos. Mensagens *enviadas pelo celular* não são republicadas como evento de webhook, e o que aconteceu enquanto o cofre estava parado se perderia - então a cada cinco minutos uma passada de histórico percorre `GET /sessions/{id}/messages` do mais novo para o mais antigo, para no último cursor salvo em `sync_checkpoints` e ignora o que for mais velho que a janela configurada (sete dias por padrão). Webhook e consulta se sobrepõem o tempo todo, o que leva ao próximo assunto.

## Gravar exatamente uma vez

O pipeline é idempotente em três níveis:

1. **Id da mensagem** - o id canônico (`origem:conta:id`) é verificado antes de gravar. O primeiro caminho que chegar vence; as cópias seguintes são descartadas sem tocar no FTS nem nos anexos.
2. **Hash do conteúdo** - um SHA-256 sobre a mensagem normalizada pega reentregas com id diferente.
3. **Mídia** - cada anexo é indexado pelo próprio SHA-256, então quando os mesmos bytes chegam de novo o arquivo já gravado é reaproveitado em vez de escrito outra vez. Como a mídia fica dentro da árvore de backup do UBack, um arquivo capturado ao vivo e depois visto por uma importação de backup é um arquivo no disco, não dois.

## O Cursor É uma Promessa

Consulta periódica precisa de cursor, e cursor é fácil de errar de um jeito que perde mensagens em silêncio. O `sync_checkpoints` é indexado por `(adaptador, escopo)` - o waxum mantém um cursor por sessão, o Telegram um por conversa mais um para o log de eventos - e uma passada só confirma o cursor depois que todas as mensagens dela foram processadas.

Dois detalhes fazem isso ser seguro. O `history.overlap` (padrão `20`) relê essa quantidade de mensagens *atrás* do cursor na passada seguinte; reler sai de graça, porque mensagens já capturadas são puladas por id/hash antes de qualquer download de mídia. E se uma mensagem da janela ainda falhar, o cursor é confirmado logo *antes* dela, nunca depois, então a próxima passada tenta de novo. Um crash custa algumas releituras, nunca uma mensagem perdida.

## O Cofre Também Vive como E-mail

O banco SQLite é o armazenamento de consulta, mas não é o arquivo. Toda mensagem também pode ser gravada como um arquivo **Maildir / RFC 5322 `.eml`** padrão, com os anexos MIME completos - o formato que qualquer cliente de e-mail lê há décadas.

Essa escolha compra duas coisas. Primeiro, longevidade: se o mymessages sumir amanhã, as mensagens continuam legíveis no Thunderbird, no mutt ou em qualquer script que saiba ler e-mail. Segundo, reconstrução sem perda: o banco SQLite pode ser apagado e completamente reindexado a partir do arquivo Maildir a qualquer momento, porque o índice é dado derivado e a árvore de e-mails é a fonte da verdade. Os anexos podem até ser guardados como referências externas sem duplicação, para que o mesmo arquivo de mídia não seja copiado em toda mensagem que o menciona.

É a mesma filosofia do resto do cofre: capture uma vez, guarde num formato aberto e trate o índice rápido como descartável.

## Metadados: qual adaptador, qual forma de captura

Toda mensagem registra de onde veio, e isso é pesquisável como qualquer outro campo:

```
meta.adapter:waxum        meta.capture:webhook
meta.adapter:telegram_mcp meta.capture:polling
meta.adapter:uback        meta.capture:backup
```

O `adapter` nomeia a ponte (`waxum`, `telegram_mcp`, `evolution`, `waha`, `folder`, `uback`…) e o `capture` diz se foi push de webhook, passada de consulta, varredura de backup ou importação de pasta. Combine com a sintaxe normal - `meta.capture:webhook after:2026-12-01 type:image` - e responda "o que chegou ao vivo neste mês" sem adivinhar.

## O bug dos milissegundos

As primeiras mensagens do webhook pareciam certas na interface e sumiam de qualquer filtro por data. Os payloads do WhatsApp trazem a data em **milissegundos**, e o adaptador gravava como **segundos** - jogando as mensagens para o ano 58915. A correção é uma normalização pequena em toda data vinda de fora, mais um comando de manutenção que conserta o que já está gravado:

```
$ mymessages repair-timestamps --config mymessages.toml
Repaired 62 message timestamp(s) (62 ms, 0 us); stats rebuilt
```

Ele reescreve as linhas e reconstrói as estatísticas materializadas mantidas por gatilho, para que painéis e ordenação de conversas concordem com os dados corrigidos.

## Como fica

![busca e filtragem em tempo real no mymessages](/static/posts/mymessages-ingestion/realtime-filter.gif)

## Detalhes que vale saber

- As duas pontes recusam, de propósito, webhooks que resolvem para endereços privados (proteção contra SSRF). O fork do waxum ganha uma opção explícita `WAXUM_ALLOW_PRIVATE_WEBHOOKS` para que um homelab aponte webhooks para a própria rede local, e a mesma saída está proposta para o telegram-mcp.
- Sessões de bot do Telegram não podem chamar os métodos de histórico que o Telegram reserva a contas de usuário. Para um bot, o adaptador recorre ao log de eventos, que traz remetente, data e ids - mas não o texto. Conteúdo completo do Telegram exige uma sessão de conta de usuário.
- O adaptador UBack e as pontes ao vivo dividem a mesma árvore de mídia, então `attachments.external_path` sempre aponta para um único arquivo, não importa quem o capturou primeiro.
