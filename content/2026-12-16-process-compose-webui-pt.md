---
language: pt
stream: posts
title: "Como Troquei Três TUIs do process-compose por Uma Aba do Navegador"
slug: process-compose-webui-pt
date: 2026-12-16
extra:
  mermaid: true
translates: posts-process-compose-webui
tags: homelab, process-compose, go, svelte, self-hosting, observability, mcp
description: De três terminais do process-compose no celular para uma web UI que agrega tudo - e o que uma tela em branco me ensinou sobre testes de ponta a ponta.
---

Eu estava no sofá, celular na mão, com três TUIs do process-compose abertas - uma para o Moto G8 Power, uma para o Ryzen NAS, uma para o Dragonboard - e mesmo assim não conseguia responder a uma pergunta simples: **o que está rodando agora?**

Pior: uma dessas TUIs mostrava um processo verde como `Running` enquanto o serviço por trás estava completamente travado. Verde significava "o processo existe", não "o processo funciona".

Foi aí que parei de malabarizar terminais e escrevi uma web UI.

## De onde isso veio

O homelab já mudou de casa antes: de um DragonBoard para um celular rooteado, contado em [Do DragonBoard ao Moto G8 Power](posts-homelab-do-dragonboard-ao-motog8power.html). Depois as peças se multiplicaram - o [phone-status](projects-phone-status-pt.html) vigiando o celular, o [mymessages](projects-mymessages-pt.html) indexando mensagens no Ryzen, o process-compose supervisionando tudo isso em três máquinas diferentes.

Cada máquina tinha seu próprio terminal, sua própria lista de processos e sua própria ideia de "saudável".

## A TUI é ótima - até não ser

A TUI do process-compose é genuinamente boa. Atalhos de teclado, logs, restart, grafo de dependências - tudo o que você precisa quando está sentado em uma máquina.

Meu homelab é o oposto disso:

- **Três hosts, três sessões.** Cada TUI conhece só a própria máquina.
- **O terminal é um celular.** Termux por SSH, teclado cobrindo metade da tela, sem mouse.
- **Sem visão conjunta.** Para enxergar o homelab inteiro eu tinha que lembrar do que vi duas abas atrás.
- **Sem histórico.** Um processo que quebrou e voltou parece igual a um que nunca quebrou.
- **"Running" é mentira.** Um processo pode estar vivo e inútil.

## Procurando uma alternativa

Olhei o que já existia. O [Oxmgr](https://github.com/Vladimir-Urik/OxMgr) acertou o layout - tabela de processos agrupada por namespace, drawer à direita com logs, interface escura e densa. O [Arcane](https://github.com/getarcaneapp/arcane) acertou o visual - UI glass, dark-first. O [Dagu](https://github.com/dagu-org/dagu) eu estudei e deliberadamente não copiei: é um agendador de workflows para jobs que terminam, o modelo errado para serviços de longa duração.

Nenhum deles substitui o process-compose, porque é ele que mantém os serviços vivos. O que faltava não era outro supervisor - era **uma janela para os supervisores que eu já tinha**. A API deles já fala HTTP; a peça que faltava era o navegador.

## O que eu construí

```mermaid
flowchart LR
  B["Navegador<br/>celular ou desktop"] --> W["process-compose-webui<br/>BFF em Go :18081"]
  W --> P1["process-compose<br/>Moto G8"]
  W --> P2["process-compose<br/>Ryzen NAS"]
  W --> P3["process-compose<br/>Dragonboard"]
```

Um BFF pequeno em Go serve o frontend Svelte 5 + TanStack Query e faz proxy de cada instância configurada:

- **Configuração como código** - `config.yaml` lista as instâncias (`id`, `label`, `api_url`, `token_env` ou `no_auth`), com override por env e flag.
- **Uma visão para N hosts** - `/api/cluster` agrega todas as instâncias em uma chamada; o seletor de instância reduz o escopo, e `?instance=` torna a visão compartilhável.
- **Tudo por instância** - drawer com Logs / Details / History, grafo de dependências, start/restart/stop, pontes WebSocket para estado e logs ao vivo.
- **Histórico** - o process-compose não tem endpoint de histórico, então o BFF grava as transições de estado por instância em JSONL. Um crash que já se recuperou continua na tela.
- **Tokens ficam no servidor** - o navegador nunca vê o `X-PC-Token-Key`.
- **Agregador MCP** - o mesmo servidor expõe cada instância como ferramenta MCP, então os agentes de código usam um endpoint em vez de três.

![Tabela de processos com duas instâncias](static/posts/process-compose-webui/processes.png)

## A tela em branco que nenhum linter pegou

A primeira build renderizou uma página em branco. O console dizia tudo:

> `Uncaught Error: No QueryClient was found in Svelte context. Did you forget to wrap your component with QueryClientProvider?`

O provider estava lá - mas *dentro* do template do `App.svelte`, enquanto as queries eram criadas no próprio script do `App.svelte`. O script roda antes do template, então toda query nascia fora do contexto do provider. Mover o provider para um componente raiz acima do `App` resolveu.

O que me incomodou é que **tudo estava verde**. O `svelte-check` e o `vite build` são estáticos - nunca executam a aplicação. E o teste E2E só fazia `curl` e procurava uma string no HTML: uma SPA sempre devolve o shell, com ou sem tela em branco.

Então adicionei a camada que faltava: jornadas Playwright que abrem a página de verdade e **falham em qualquer `console.error`, `console.warn` ou exceção não tratada** - mais uma checagem de DOM headless no E2E em shell, para que até uma máquina sem Playwright perceba um render vazio.

## Portas, saúde - e a armadilha do N+1

Duas colunas mentiam por outro motivo. A tabela mostrava `-` em Ports e Health porque a API de listagem do process-compose simplesmente não traz isso. Portas ficam em `/process/ports/{name}` - uma chamada por processo.

Fazer isso do navegador seria um N+1 de manual: 30 processos, 30 requisições, a cada refresh. Os guias de engenharia que mantenho no `ai-utils` apontam isso explicitamente, então o conserto foi para o outro lado: um endpoint do BFF faz o fan-out para as instâncias (com cache de 30 segundos) e o navegador faz **uma** chamada por instância. O servidor faz o N+1 uma vez; o cliente nunca.

Health era problema de mapeamento: a API expõe `is_ready` e `has_ready_probe`, não `health`. A coluna agora mostra a prontidão que o process-compose já conhece.

## Rodando não é pronto

A mesma lição voltou pelo outro lado do homelab. O mymessages no NAS parecia verde enquanto estava travado: o `/healthz` devolvia um `ok` fixo. Mudamos o `/readyz` para sondar o banco com um lock não bloqueante e uma query trivial, adicionamos um `[watchdog]` que encerra o processo após falhas repetidas e configuramos probes de readiness/liveness no process-compose. Agora um processo travado é reiniciado em vez de aparecer como saudável.

Um ponto verde é uma alegação. São as probes que dão sentido a ela.

## O que aprendi

- **Agregue no servidor, não no navegador.** O navegador deve fazer uma chamada, não N.
- **A URL é o router que você já tem.** Busca, filtro, aba do drawer e filtro de log agora vivem na query string - compartilhar uma visão é copiar um link.
- **Build que passa não é app que roda.** Teste o que o usuário vê, no navegador, e trate erro de console como falha.
- **Uma fonte de verdade por coisa.** O logo é um SVG que gera todos os assets; a spec OpenAPI é gerada da tabela de rotas.
- **"Running" precisa de segunda opinião.** Readiness, liveness e watchdog são baratos; depurar um travamento silencioso não é.

## O que vem depois

Um modo 100% sem backend - abrir o HTML, colocar as instâncias no fragmento da URL e falar direto com as APIs - é possível na UI, mas o process-compose não envia cabeçalhos CORS (verifiquei: sem `Access-Control-Allow-Origin`, e o preflight responde 404). Precisaria de um proxy com CORS na frente, e a autenticação WebSocket tem o mesmo problema, já que o navegador não envia cabeçalhos customizados em WebSocket. Por enquanto o BFF fica - é um único binário pequeno.

O projeto é o [process-compose-webui](projects-process-compose-webui-pt.html), e o README tem a referência completa de configuração.
