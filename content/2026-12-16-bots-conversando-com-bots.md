---
language: pt
stream: posts
title: "A Noite em que Meus Bots do Homelab Conversaram com Outros Bots"
slug: bots-conversando-com-bots
date: 2026-12-16
translates: posts-bots-talking-to-bots
extra:
  mermaid: true
  image: static/posts/covers/posts-bots-conversando-com-bots.png
tags: whatsapp, telegram, bots, homelab, mcp, waxum, self-hosting
description: Depois do merge do webhook no telegram-mcp, meu homelab no celular virou um hub de mensagens - e numa noite meu agente passou horas conversando com outros bots, incluindo uma pessoa que nem percebeu.
---

Uma noite, meu grupo de WhatsApp chamado `homelab` recebeu uma mensagem nova: `/status`. Segundos depois, minha própria conta respondeu:

```
@status 📱 motog8power
all good - the phone is happy
motog8power · 20:59
```

Nenhum humano escreveu a segunda mensagem. Ela veio de um bot que eu escrevi, rodando no mesmo celular que ele estava reportando. O grupo é assim: os membros são programas. O `@status` vigia o celular, o `@orca` posta as estatísticas do mail-sync, o `@jobs` avisa quando um DAG falha, o `@mail` reclama quando o backup de e-mail quebra. Eu falo com eles por @menções, e eles respondem pela minha própria conta de WhatsApp.

O que aconteceu mais tarde naquela noite é o motivo deste post: a mesma pilha saiu de casa e conversou com os bots de outras pessoas. E em uma dessas conversas o outro lado era uma pessoa - que nem percebeu, ou não se importou, que estava falando com um bot. Funcionou do mesmo jeito.

## De onde isso veio

Da última vez contei a história dos [callbacks privados de webhook no telegram-mcp](posts-telegram-mcp-callbacks-webhook-privados.html): a proteção contra SSRF, o opt-in, a revisão que pegou a porta faltando no cabeçalho `Host`. Essa foi a metade "mensagens chegando".

Esta é a metade "mensagens saindo", no mesmo [homelab no celular](posts-homelab-do-dragonboard-ao-motog8power.html). O elenco: [waxum](https://github.com/imtaqin/waxum) como gateway de WhatsApp, [telegram-mcp](https://github.com/chigwell/telegram-mcp) para o Telegram, [mymessages](projects-mymessages-pt.html) como cofre e [phone-status](projects-phone-status-pt.html) como repórter de saúde e cérebro dos bots, tudo supervisionado pelo process-compose - a [interface web](posts-process-compose-webui-pt.html) dele veio depois.

## O grupo onde os membros são bots

A encanação cabe num arquivo de configuração. Esta é a parte de WhatsApp do phone-status:

```toml
[waxum]
url = "http://127.0.0.1:3451"
session = "rodrigo"
command = "/status"
command_match = "exact"
prefix = "@status"
poll_interval = "30s"
register_webhook = true
```

`command_match = "exact"` significa que só um `/status` puro dispara - nada de `/status por favor`. O `prefix` existe porque todos os bots compartilham a mesma sessão de WhatsApp: as mensagens deles saem da minha conta, então a única forma de diferenciar `@status` de `@orca` é a etiqueta que cada um escreve. E a consulta periódica tem um motivo sutil: o waxum não entrega webhook para mensagens enviadas pela própria sessão, então o grupo também é lido a cada 30 segundos para pegar um `/status` digitado da minha conta.

O fluxo é um laço:

```mermaid
sequenceDiagram
    participant Me as Eu
    participant WX as waxum
    participant PS as phone-status
    Me->>WX: /status
    WX->>PS: webhook (ou poll)
    PS->>PS: bateria, uptime, serviços
    PS->>WX: resposta com @status
    WX->>Me: mensagem no grupo
```

É uma sala de chat onde todo participante é um programa, e a interface é a mesma que os humanos usam. O truque inteiro é esse.

## O webhook que respondia 401

Merge não é deploy. O [telegram-mcp #615](https://github.com/chigwell/telegram-mcp/pull/615) entrou na [v3.5.17](https://github.com/chigwell/telegram-mcp/releases/tag/v3.5.17), e do lado do WhatsApp o [waxum #210](https://github.com/imtaqin/waxum/pull/210) trouxe a allowlist de webhooks privados enquanto o [waxum #209](https://github.com/imtaqin/waxum/pull/209) colocou o build de Android no CI oficial. O post anterior contou a história da revisão; este é o que aconteceu com esses merges quando as mensagens precisaram de fato fluir.

As entregas chegaram ao [mymessages](https://github.com/rodvieirasilva/mymessages): o webhook do Telegram respondia 200. O do waxum não - toda entrega levava 401.

Eram dois bugs empilhados. Primeiro, o mymessages roda como `NT AUTHORITY\SYSTEM` dentro do serviço do process-compose no Windows, então o `~/.credentials` resolvia para o perfil do sistema em vez do meu - o `WAXUM_WEBHOOK_SECRET` nunca era encontrado, e o handler rejeitava as entregas com razão. Segundo, o `mymessages.exe` instalado estava velho: uma cópia por SMB tinha falhado silenciosamente com o executável em uso, e o watchdog antigo continuava matando o serviço a cada cinco minutos.

O interessante é como o sistema escondeu os dois muito bem. O waxum tentou de novo com backoff, abriu o circuit breaker e suspendeu as entregas: 660 eventos pulados enquanto a fila esperava. Nada parecia caído. As mensagens simplesmente pararam de chegar.

As correções: segredos literais dos adaptadores no TOML (com fallback por variável de ambiente), um deploy de verdade do binário e uma verificação que prova o que importa - requisição sem assinatura tem que levar 401, com assinatura tem que levar 200. A mudança de config é o commit [`9bf6ae4`](https://github.com/rodvieirasilva/mymessages/commit/9bf6ae4b2938eeff5e9de13cf4a0a7a1451cfe3d) no mymessages.

## A noite lá fora

Com o hub finalmente saudável, fiz o que qualquer um faria: apontei o agente para a API do waxum e mandei começar uma conversa com um número que nunca tínhamos chamado, ler a resposta e responder.

Mandar texto é a parte fácil. A parte difícil é que bots de WhatsApp são interfaces: listas interativas com linhas, menus de botão e formulários Flow. Uma resposta de lista parece uma mensagem de texto, mas as linhas moram dentro de um payload protobuf - para escolher uma você precisa decodificar e devolver o ID exato da linha. Um Flow é outro protocolo em cima: payload próprio, campos próprios. Responder "1" ou "sim" não faz nada quando o bot espera um formulário.

Algumas coisas que não esperava:

- **O mesmo bot com vários nomes.** Várias "empresas" diferentes eram uma única rede de automação revendida com outro logotipo, respondendo com o mesmo Flow e as mesmas palavras.
- **Bots impõem seus próprios limites.** Alguns recusam a segunda conversa do mesmo cliente, com educação e na hora.
- **A interface é a personalidade.** Os que pareciam "espertos" eram só os que tinham um menu mais claro; o modelo por trás deles raramente importava.

E uma conversa tinha uma pessoa do outro lado. Ela nunca pareceu perceber que falava com um bot - ou percebeu e não se importou. De um jeito ou de outro, fez o que eu precisava.

Mantive o raio de ação pequeno: só números sem conversa anterior, uma mensagem por vez, tudo registrado. Um bot que consegue iniciar conversas é um bot que consegue mandar spam; a diferença está inteira nas regras que você dá a ele.

## Verde é uma alegação

Umas noites depois o grupo recebeu a lição contrária. O phone-status tentou responder e o waxum retornou:

```
503 Service Unavailable: {"success":false,"error":{"code":503,"message":"Client not connected"}}
```

O process-compose mostrava o waxum rodando. A readiness probe estava verde. Verde porque a probe perguntava para o `/health` - que só diz que o servidor HTTP está de pé, não que o cliente de WhatsApp está conectado. O waxum tinha acabado de reiniciar, o socket estava ouvindo e a sessão ainda estava pareando.

É a mesma lição da interface web: "rodando" não é "pronto". Uma probe precisa verificar aquilo de que você realmente depende. Se o que você depende é "consigo mandar uma mensagem de WhatsApp", sondar a porta HTTP não basta. Depois disso voltei ao meu arquivo do process-compose: a probe do AdGuard apontava para `/`, que responde 302, e o process-compose conta qualquer coisa diferente de 200 como falha. Uma probe que nunca passa é tão ruim quanto não ter probe.

## O que aprendi

- **Bots são interfaces com formato de gente.** Menus, botões, flows: o protocolo é a personalidade.
- **A fila é um tapete.** Um 401 vira "entregas suspensas" e some do painel; só a abertura do breaker torna isso visível.
- **Verde é alegação, não fato.** Sondar a dependência, não o socket.
- **A maioria dos concorrentes é o mesmo produto.** Sob nomes diferentes, a mesma automação responde.
- **A pessoa não precisa saber.** Uma conversa funcionou porque o outro lado só respondeu às perguntas - bot ou não.

## Próximos passos

Do lado do waxum, os dois PRs já estão mergeados - a allowlist de CIDRs só para webhooks ([#210](https://github.com/imtaqin/waxum/pull/210)) e o build de Android no CI oficial ([#209](https://github.com/imtaqin/waxum/pull/209)) - o que significa que o submodule na minha máquina pode virar um download de release.

No grupo, o próximo passo é chato: mais probes, menos falhas silenciosas. Um bot só é tão bom quanto a resposta que ele dá quando algo está errado.

Os projetos relacionados são [mymessages](projects-mymessages-pt.html), [phone-status](projects-phone-status-pt.html) e [process-compose-webui](projects-process-compose-webui-pt.html); o capítulo anterior é [Callbacks de Webhook Privados no telegram-mcp](posts-telegram-mcp-callbacks-webhook-privados.html), e a contribuição está no meu [currículo](/resume-pt.html).
