---
language: pt
stream: posts
title: "Compilar, Conectar, Conversar: o waxum no Meu Homelab de Celular"
slug: bots-conversando-com-bots
date: 2026-12-16
translates: posts-bots-talking-to-bots
extra:
  mermaid: true
  image: static/posts/covers/posts-bots-conversando-com-bots.png
tags: whatsapp, telegram, bots, homelab, mcp, waxum, self-hosting
description: Compilei o waxum para Android, conectei ao mymessages para que cada mensagem pare num cofre pesquisável e, enfim, teste com pessoas reais — bots e um humano que nunca percebeu que estava falando com um bot no meu celular.
---

A mensagem chegou num domingo à noite. Minha própria conta de WhatsApp, num grupo chamado `homelab` onde todos os membros são programas, respondeu a `@status` com um relatório de bateria. Nada de novo — meus bots fazem isso o tempo todo.

O que foi incomum aconteceu uma hora depois. Apontei o agente para a API do waxum e disse para ele iniciar uma conversa com um número que nunca tínhamos chamado. O bot respondeu. Então outro. E uma das conversas tinha uma pessoa do outro lado — alguém que nunca pareceu perceber que estava falando com um bot rodando no meu celular, ou percebeu e não se importou.

Três coisas tinham de ser verdade para isso funcionar. Eu tinha de **compilar** o waxum para Android. Eu tinha de **conectá-lo** ao mymessages para que cada mensagem pare num cofre pesquisável. E eu tinha de **testar com pessoas reais** — números reais, bots reais, uma pessoa real — não contas de teste.

Esta é a história desses três atos.

## De onde isso veio

Da última vez contei a história dos [callbacks privados de webhook no telegram-mcp](posts-telegram-mcp-callbacks-webhook-privados.html): a proteção contra SSRF, o opt-in, a revisão que pegou a porta faltando no cabeçalho `Host`. Essa foi a metade "mensagens chegando".

Esta é a metade "mensagens saindo", no mesmo [homelab de celular](posts-homelab-do-dragonboard-ao-motog8power.html): um Moto G8 Power rooteado rodando AdGuard Home, Caddy, SSH e as APIs de mensagens. O elenco: o [waxum](https://github.com/imtaqin/waxum) como gateway de WhatsApp, o [telegram-mcp](https://github.com/chigwell/telegram-mcp) para o Telegram, o [mymessages](projects-mymessages-pt.html) como cofre e o [phone-status](projects-phone-status-pt.html) como repórter de saúde e cérebro dos bots, tudo supervisionado pelo process-compose — a [interface web](posts-process-compose-webui-pt.html) dele veio depois.

## Ato I: Compilar

O waxum é um gateway REST em Rust: sessões, mensagens, mídia e webhooks atrás de um token. Rodá-lo no celular exigiu compilação cruzada para Android — musl estático via Zig e o Android NDK, alvo `aarch64-linux-android`. Ambas as compilações foram testadas no aparelho.

O suporte à compilação para Android subiu como o [waxum #209](https://github.com/imtaqin/waxum/pull/209), e tudo no celular é reproduzível a partir do [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power): uma tarefa do `mise` por assunto, incluindo `waxum-build` e `waxum-install`.

Com o #209 e o [#210](https://github.com/imtaqin/waxum/pull/210) (a allowlist de CIDRs só para webhooks) mergeados, o submódulo na minha máquina pode eventualmente virar um download de release — nada de compilar à mão.

## Ato II: Conectar

O [mymessages](https://github.com/rodvieirasilva/mymessages) transforma as duas pontes num único cofre SQLite pesquisável. O waxum pode enviar por push: na inicialização, o mymessages consulta os webhooks de cada sessão e registra `http://<cofre>/v1/webhook/waxum` se ele ainda não existir. Uma mensagem do WhatsApp recebida chega ao cofre quase na hora.

Eis o caminho feliz. O trabalho de verdade foi o 401.

As entregas chegaram ao mymessages: o webhook do Telegram respondia 200. O do waxum não — toda entrega levava 401. Eram dois bugs empilhados. Primeiro, o mymessages roda como `NT AUTHORITY\SYSTEM` dentro do serviço do process-compose no Windows, então o `~/.credentials` resolvia para o perfil do sistema em vez do meu — o `WAXUM_WEBHOOK_SECRET` nunca era encontrado, e o handler rejeitava as entregas com razão. Segundo, o `mymessages.exe` implantado estava desatualizado: uma cópia por SMB tinha falhado silenciosamente com o executável em uso, então o watchdog antigo continuava matando o serviço a cada cinco minutos.

O interessante é como o sistema escondia os dois muito bem. O waxum tentou de novo com backoff, abriu o disjuntor e suspendeu as entregas: 660 eventos pulados enquanto a fila esperava. Nada parecia caído. As mensagens simplesmente pararam de chegar.

As correções: segredos literais dos adaptadores no TOML (com fallback por variável de ambiente), um deploy de verdade do binário e uma verificação que prova o que importa — requisição sem assinatura tem de levar 401, com assinatura tem de levar 200. A mudança de config é o commit [`9bf6ae4`](https://github.com/rodvieirasilva/mymessages/commit/9bf6ae4b2938eeff5e9de13cf4a0a7a1451cfe3d) no mymessages.

Por baixo dos panos, cada ponte ganha um adaptador fino cuja única função é transformar um payload num `CanonicalMessage` — origem, conta, conversa, remetente, data, texto, anexos, JSON bruto — e entregá-lo ao `StoragePipeline` compartilhado. A ingestão é idempotente em três níveis: id da mensagem, hash de conteúdo (SHA-256 sobre a mensagem normalizada) e mídia (chaveada pelo próprio SHA-256, então os mesmos bytes são armazenados uma vez). A consulta periódica mantém um cursor por sessão em `sync_checkpoints`, confirmado somente depois que todas as mensagens da passagem foram processadas — uma queda custa releituras, nunca mensagens perdidas.

E como ambas as pontes recusam webhooks que resolvam para endereços privados (uma proteção contra SSRF), o fork do waxum adiciona uma opção explícita `WAXUM_ALLOW_PRIVATE_WEBHOOKS` para que um homelab aponte webhooks para a própria rede local.

## Ato III: Conversar com pessoas reais

Com o hub finalmente saudável, apontei o agente para a API do waxum e mandei começar uma conversa com um número que nunca tínhamos chamado, ler a resposta e responder.

Enviar texto é a parte fácil. Bots de WhatsApp são interfaces: listas interativas com linhas, menus de botão e formulários Flow. Uma resposta de lista parece uma mensagem de texto, mas as linhas moram dentro de um payload protobuf — para escolher uma você precisa decodificá-la e devolver o ID exato da linha. Um Flow é outro protocolo em cima: payload próprio, campos próprios. Responder "1" ou "sim" não faz nada quando o bot espera um formulário.

Algumas coisas que não esperava:

- **O mesmo bot com vários nomes.** Várias "empresas" diferentes eram uma única rede de automação revendida com outro logotipo, respondendo com o mesmo Flow e as mesmas palavras.
- **Bots impõem seus próprios limites.** Alguns recusam a segunda conversa do mesmo cliente, com educação e na hora.
- **A interface é a personalidade.** Os que pareciam "espertos" eram só os que tinham um menu mais claro; o modelo por trás deles raramente importava.

E uma conversa tinha uma pessoa do outro lado. Ela nunca pareceu perceber que falava com um bot — ou percebeu e não se importou. De um jeito ou de outro, fez o que eu precisava.

Mantive o raio de ação pequeno: só números sem conversa anterior, uma mensagem por vez, tudo registrado. Um bot que consegue iniciar conversas é um bot que consegue mandar spam; a diferença está inteira nas regras que você dá a ele.

## Verde é uma alegação

Umas noites depois o grupo recebeu a lição contrária. O phone-status tentou responder e o waxum retornou:

```
503 Service Unavailable: {"success":false,"error":{"code":503,"message":"Client not connected"}}
```

O process-compose mostrava o waxum rodando. A readiness probe estava verde. Verde porque a probe perguntava para o `/health` — que só diz que o servidor HTTP está de pé, não que o cliente de WhatsApp está conectado. O waxum tinha acabado de reiniciar, o socket estava ouvindo e a sessão ainda estava pareando.

É a mesma lição da interface web: "rodando" não é "pronto". Uma probe precisa verificar aquilo de que você realmente depende. Se o que você depende é "consigo mandar uma mensagem de WhatsApp", sondar a porta HTTP não basta. Depois disso voltei ao meu arquivo do process-compose: a probe do AdGuard apontava para `/`, que responde 302, e o process-compose conta qualquer coisa diferente de 200 como falha. Uma probe que nunca passa é tão ruim quanto não ter probe.

```mermaid
sequenceDiagram
    participant Me as Eu
    participant WX as waxum
    participant MM as mymessages
    participant PS as phone-status
    Me->>WX: /status
    WX->>MM: webhook (CanonicalMessage)
    WX->>PS: webhook (ou consulta periódica)
    PS->>PS: bateria, uptime, serviços
    PS->>WX: resposta com @status
    WX->>Me: mensagem no grupo
```

## O que aprendi

- **Compilar, conectar, conversar — nesta ordem.** A compilação para Android tinha de existir antes de qualquer coisa enviar, e o cofre tinha de receber antes das conversas importarem.
- **Bots são interfaces com formato de gente.** Menus, botões, flows: o protocolo é a personalidade.
- **A fila é um tapete.** Um 401 vira "entregas suspensas" e some do painel; só a abertura do disjuntor torna isso visível.
- **Verde é alegação, não fato.** Sondar a dependência, não o socket.
- **A maioria dos concorrentes é o mesmo produto.** Sob nomes diferentes, a mesma automação responde.
- **A pessoa não precisa saber.** Uma conversa funcionou porque o outro lado só respondeu às perguntas — bot ou não.

## Próximos passos

Do lado do waxum, os dois PRs já estão mergeados — a allowlist de CIDRs só para webhooks ([#210](https://github.com/imtaqin/waxum/pull/210)) e a compilação para Android no CI oficial ([#209](https://github.com/imtaqin/waxum/pull/209)) — o que significa que o submódulo na minha máquina pode virar um download de release.

No grupo, o próximo passo é chato: mais probes, menos falhas silenciosas. Um bot só é tão bom quanto a resposta que ele dá quando algo está errado.

Os projetos relacionados são [mymessages](projects-mymessages-pt.html), [phone-status](projects-phone-status-pt.html), [process-compose-webui](projects-process-compose-webui-pt.html) e [homelab-motog8power](projects-homelab-motog8power-pt.html); o capítulo anterior é [Callbacks de Webhook Privados no telegram-mcp](posts-telegram-mcp-callbacks-webhook-privados.html), e a contribuição está no meu [currículo](/resume-pt.html).
