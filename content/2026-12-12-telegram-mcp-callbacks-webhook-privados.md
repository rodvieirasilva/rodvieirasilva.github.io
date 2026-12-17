---
language: pt
stream: posts
title: "Callbacks de Webhook Privados no telegram-mcp"
slug: telegram-mcp-callbacks-webhook-privados
date: 2026-12-12
translates: posts-telegram-mcp-private-webhook-callbacks
extra:
  image: static/posts/covers/posts-telegram-mcp-callbacks-webhook-privados.png
  mermaid: true
tags: telegram, mcp, python, ssrf, webhooks, homelab, open-source
description: A trajetória do PR #615 - de uma proteção contra SSRF que bloqueava meu próprio receptor na rede local até um opt-in mergeado, incluindo a revisão que pegou a porta faltando no Host e os literais IPv6 sem colchetes.
---

O merge entrou às 19:35 UTC: [PR #615](https://github.com/chigwell/telegram-mcp/pull/615) no [chigwell/telegram-mcp](https://github.com/chigwell/telegram-mcp), lançado na [v3.5.17](https://github.com/chigwell/telegram-mcp/releases/tag/v3.5.17). Parece um diff pequeno - uma variável de ambiente e algumas linhas no caminho do callback -, mas foram duas rodadas de revisão e aprendi mais sobre authority de URL do que eu esperava. Foi assim.

## De onde veio

Meu [homelab](/posts-homelab-do-dragonboard-ao-motog8power.html) roda num Moto G8 Power rooteado. Entre outras coisas, roda o telegram-mcp, que expõe meu bot do Telegram via MCP, e o [mymessages](/projects-mymessages-pt.html), o cofre SQLite onde quero que toda mensagem caia.

O plano é simples: acontece algo no Telegram, o telegram-mcp empurra para o mymessages pela rede local, e a mensagem vira pesquisável um segundo depois. Sem polling, sem nuvem no meio, só dois serviços no mesmo celular conversando.

## A parede

A primeira tentativa morreu na hora, e por um bom motivo. O telegram-mcp tem uma proteção contra SSRF nos callbacks, e ela é rígida de propósito:

- só `https`
- só porta 443
- sem credenciais, sem fragmento
- e o endereço resolvido precisa ser roteável publicamente

Essa última regra é a importante. A URL do webhook é entrada controlada por quem chama. Se o servidor conecta alegremente em `169.254.169.254` ou `127.0.0.1`, ele vira um proxy para sondar a rede interna. Então a proteção resolve o host, confere todos os endereços e depois - essa é a parte boa - o `post_webhook` resolve o host **uma única vez**, conecta no IP resolvido e mantém o nome original no cabeçalho `Host` e no SNI do TLS. Esse pinning fecha a janela de DNS rebinding: uma segunda resolução entre a checagem e a conexão poderia apontar para outro lugar.

Meu receptor é `http://mymessages.home.arpa`, no mesmo celular. Endereço privado, HTTP puro, porta 80. Bloqueado três vezes.

## O primeiro patch

Fiz o fork, criei a branch `allow-private-webhooks` e adicionei um opt-in: `TELEGRAM_ALLOW_PRIVATE_WEBHOOKS=1` (também `true`/`yes`/`on`). Com ele ligado, o `callback_url` aceita `http` ou `https` em qualquer porta, e o `post_webhook` pula a checagem de endereço. O padrão continua exatamente como era - isso importava desde o começo, porque uma saída de segurança que muda o comportamento padrão não é saída, é regressão.

Também corrigi uma coisa pequena que vi testando: a URL fixada mantinha o IP resolvido, mas perdia o esquema e a porta não padrão do alvo. Agora mantém os dois. Entraram dois testes (`test_private_callback_requires_opt_in`, `test_private_webhook_delivery_when_allowed`), uma entrada em `docs/configuration.md`, e a suíte passou: 69 testes.

Aí abri o PR e esperei.

## Primeira revisão: Black

O primeiro comentário foi sobre formatação:

> Hi, could you run the repository’s Black formatter on telegram_mcp/event_webhooks.py and tests/test_mcp_events.py and push the changes? The formatting check currently fails.

Justo. Rodei o Black, empurrei, e os cinco checks ficaram verdes. Nada demais, mas é o lembrete de que CI vermelho é PR vermelho, não importa quão boa seja a lógica.

## Segunda revisão: o bug da authority

Aí veio o comentário que realmente importou:

> Thanks for adding private callbacks! Could you please preserve the port in the Host header when it is non-default, and bracket IPv6 literals? For example, http://example.local:8080/ should send Host: example.local:8080. Tests for these cases would be helpful.

Exato. A URL fixada tinha a porta, mas o cabeçalho `Host` explícito era só `host` - o nome. Então uma requisição para `http://example.local:8080/` saía assim:

```
POST http://192.168.1.10:8080/...
Host: example.local
```

Para um receptor que faz roteamento por virtual host, esse é o site errado. A URL diz uma coisa, o cabeçalho diz outra, e o cabeçalho é no que a maioria dos servidores acredita. A correção é montar uma única string de authority e usá-la de forma consistente:

```python
host_header = f"[{host}]" if ":" in host else host
if port != default_port:
    host_header += f":{port}"
```

A parte de IPv6 era o mesmo bug com outra roupa. `urlsplit("http://[fd00::1]:8080/")` devolve `hostname == "fd00::1"` - colchetes removidos. Eles precisam voltar quando o host é usado dentro de uma authority, senão o resultado nem é uma URL válida. Também parei de passar literais de IP pelo IDNA, que não faz sentido para um endereço.

Dois testes entraram: um verificando o cabeçalho `Host` e a URL fixada com porta não padrão, outro para literal IPv6. 71 testes passando, Black limpo.

## Como fica o fluxo

```mermaid
sequenceDiagram
    participant App as mymessages
    participant TM as telegram-mcp
    participant DNS as DNS
    participant RX as Receptor :8080
    App->>TM: registra callback
    TM->>TM: valida esquema + endereço
    TM->>DNS: resolve mymessages.home.arpa
    DNS-->>TM: 192.168.1.10
    TM->>RX: POST (Host: mymessages.home.arpa:8080)
    RX-->>TM: 200 OK
    TM-->>App: evento entregue
```

A proteção, camada por camada:

| Camada | Padrão | Com `TELEGRAM_ALLOW_PRIVATE_WEBHOOKS=1` |
| --- | --- | --- |
| `callback_url` (checagem imediata) | https, porta 443, sem credenciais/fragmento | http ou https, qualquer porta |
| checagem de endereço no `post_webhook` | só unicast público | pulada para callbacks configurados pelo operador |
| pinning de DNS | sempre | sempre |

## O que aprendi

- **Opt-in não pode mexer no padrão.** O diff inteiro depende de uma variável de ambiente; sem ela, o caminho antigo fica intacto.
- **`Host` faz parte da URL que você acha que está chamando.** Testei a URL fixada e esqueci o cabeçalho que a sobrepõe. A revisão pegou o que meu teste não pegou: eu verificava `request.url`, não `request.headers["host"]`.
- **IPv6 é detalhe permanente.** Os colchetes aparecem e desaparecem dependendo da camada - a entrada do `urlsplit` tem, o `.hostname` não tem, a authority precisa de novo.
- **PR pequeno ganha revisão rápida e cuidadosa.** Duas rodadas, as duas específicas e as duas certas.

## Próximos passos

O mesmo problema existe no lado do WhatsApp. Meu [PR #210 no waxum](https://github.com/imtaqin/waxum/pull/210) começou com uma chave global e está sendo estreitado para uma allowlist de CIDRs só para webhooks (`WAXUM_PRIVATE_WEBHOOK_CIDRS`), para o homelab nomear exatamente as redes em que confia, com link-local sempre bloqueado. Outro repositório, a mesma lição: limite a saída de segurança ao que precisa dela.

No celular, o próximo passo é chato: atualizar o clone do Termux para a v3.5.17 e definir `TELEGRAM_ALLOW_PRIVATE_WEBHOOKS=1` para os eventos de push do Telegram finalmente chegarem ao cofre.

A contribuição está listada no meu [currículo](/resume-pt.html), e o PR é o [chigwell/telegram-mcp#615](https://github.com/chigwell/telegram-mcp/pull/615).

O próximo capítulo é [A Noite em que Meus Bots do Homelab Conversaram com Outros Bots](posts-bots-conversando-com-bots.html) - o que aconteceu quando as mensagens começaram a fluir.
