---
language: pt
stream: posts
title: "Callbacks de Webhook Privados no telegram-mcp"
slug: telegram-mcp-callbacks-webhook-privados
date: 2026-12-12
translates: posts-telegram-mcp-private-webhook-callbacks
extra:
  image: static/posts/covers/posts-telegram-mcp-callbacks-webhook-privados.png
tags: telegram, mcp, python, ssrf, webhooks, homelab, open-source
description: A opção de callbacks privados de webhook entrou no telegram-mcp - como funciona a proteção contra SSRF, o que a revisão mudou (porta no Host, IPv6) e o que isso destrava no homelab.
---

O [homelab](/posts-homelab-do-dragonboard-ao-motog8power.html) roda o [telegram-mcp](https://github.com/chigwell/telegram-mcp) no celular, e o [mymessages](/projects-mymessages-pt.html) quer receber os eventos do Telegram pela rede local. Isso era impossível: o telegram-mcp só aceitava callback HTTPS público na porta 443 - uma proteção contra SSRF fazendo seu trabalho, mas sem saída para um destino privado.

O [PR #615](https://github.com/chigwell/telegram-mcp/pull/615) adiciona a opção, e ele já foi mergeado e lançado na [v3.5.17](https://github.com/chigwell/telegram-mcp/releases/tag/v3.5.17): `TELEGRAM_ALLOW_PRIVATE_WEBHOOKS=1`.

## O que a proteção faz de fato

O caminho do callback tem duas camadas. O `callback_url` valida a entrada logo de cara: só https, só porta 443, sem credenciais nem fragmento. Depois o `post_webhook` resolve o host **uma vez**, conecta no IP resolvido e mantém o nome original no cabeçalho `Host` e no SNI do TLS. Esse pinning é o que fecha a janela de DNS rebinding - uma segunda resolução entre a checagem e a conexão poderia apontar para `169.254.169.254`.

Com a opção ligada, a primeira camada também aceita `http` e qualquer porta, e a segunda pula a checagem de endereço público para os endereços resolvidos.

## A rodada de revisão que importou

O mantenedor pediu formatação com Black primeiro - mecânico, rapidinho. Depois uma segunda revisão pegou dois detalhes de verdade:

1. **Faltava a porta no cabeçalho `Host`.** A URL fixada mantinha `:8080`, mas o cabeçalho explícito era só `mymessages.home.arpa`. Um receptor com virtual hosts mandaria a requisição para o lugar errado. Agora `http://example.local:8080/` envia `Host: example.local:8080`.
2. **Literais IPv6 sem colchetes.** O `urlsplit` remove os colchetes de `[fd00::1]`, então eles precisam voltar na authority: `Host: [fd00::1]:8080`. O literal também deixou de passar pelo IDNA.

Os dois ganharam teste ([commit 375f752](https://github.com/chigwell/telegram-mcp/pull/615)): um verificando o `Host` e a URL fixada com porta não padrão, outro para IPv6.

## Como usar

```bash
export TELEGRAM_ALLOW_PRIVATE_WEBHOOKS=1
# depois registre um callback como:
#   http://mymessages.home.arpa:8080/v1/webhook/telegram
```

Só habilite em rede confiável: a opção relaxa de propósito a proteção contra SSRF para callbacks configurados pelo operador. O padrão continua estrito.

A mesma conversa está acontecendo no lado do WhatsApp - meu PR no [waxum](https://github.com/imtaqin/waxum) troca a chave global por uma allowlist de CIDRs só para webhooks, para o homelab nomear exatamente as redes em que confia.
