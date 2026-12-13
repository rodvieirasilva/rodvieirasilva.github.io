---
language: pt
stream: posts
title: "pje-fluxo: Enxergando um Fluxo Judicial como Grafo"
slug: pje-fluxo-visualizador-jbpm
date: 2026-12-13
translates: posts-pje-fluxo-jbpm-visualizer
extra:
  image: static/posts/covers/posts-pje-fluxo-visualizador-jbpm.png
tags: javascript, jbpm, xml, pje, monaco, vis-network
description: Uma ferramenta pequena de navegador que interpreta as definições jBPM XML do PJe e as desenha como grafo interativo ao lado de um editor Monaco - feita porque ler um fluxo de 5.000 linhas de XML na mão não é um bom uso de nenhuma tarde.
---

No Judiciário brasileiro, muita da lógica de um processo mora em arquivos **jBPM XML**: a definição do fluxo do PJe (*Processo Judicial Eletrônico*). Eles descrevem estados, decisões, tarefas e transições - e são lidos por máquinas e mantidos por pessoas. O problema é que um fluxo real tem milhares de linhas de XML, e entendê-lo rolando a tela significa segurar o grafo inteiro na cabeça.

Escrevi o **pje-fluxo** para parar de fazer isso: uma ferramenta de navegador que mostra o XML de um lado (Monaco Editor, o do VS Code) e o fluxo como grafo interativo do outro (vis-network). Edita o XML, clica em atualizar, e o grafo redesenha. Está em [rodvieirasilva/pje-fluxo](https://github.com/rodvieirasilva/pje-fluxo).

## O Que Ele Faz

O parser lê o XML jBPM e mapeia cada tipo de nó para uma forma visual distinta:

- `start-state` e `end-state` - círculos, a entrada e a saída do fluxo
- `decision` - elipse, porque decisão é onde o fluxo se abre
- `node`, `process-state` e `task-node` - caixas de papéis diferentes
- transições - setas direcionadas entre nós

O mapeamento parece trivial até você tentar: o ponto de uma boa visualização é reconhecer o *tipo* do nó antes de ler o rótulo. A decisão ser elipse não é enfeite - é a forma da pergunta.

O repositório vem com `ANPREV.fluxo.xml`, um fluxo judicial real, já carregado. Abrir a página é olhar para algo de verdade, em vez de um hello-world.

## Por Que Local

Um arquivo de fluxo judicial pode conter nomes de estados internos, descrições de tarefas e regras de roteamento de um processo real. Subir isso num visualizador de grafo online qualquer não é algo que eu faria, e não queria que ninguém precisasse. O pje-fluxo é uma página estática: o XML nunca sai do navegador. Não há backend, telemetria nem conta.

Isso também facilita rodar: `mise run dev` sobe um servidor local mínimo, e a página publicada é só arquivos estáticos.

## Como É Construído

Sem framework, sem build além de JavaScript puro:

- `src/parser.js` transforma o XML em nós e arestas usando `@xmldom/xmldom` - o mesmo parser nos testes e no navegador.
- Monaco Editor e vis-network entram como assets do navegador.
- `scripts/serve.mjs` é o servidor local; as tarefas do `mise` embrulham instalação, dev, testes, Gitleaks e a geração das capturas/GIF.

Os testes são deliberadamente em duas camadas: unitários (`node:test` + xmldom) para o parser, onde mora a lógica de verdade, e um E2E em Playwright que abre a página, carrega o exemplo e confere que o grafo renderiza. O parser é a parte que pode quebrar em silêncio com um XML fora do padrão; o E2E é a parte que prova que o usuário ainda consegue ver.

## O Que Eu Aprendi

- **Parser mais renderizador é um produto respeitável.** Não precisa de framework para fazer ferramenta útil.
- **Forma é semântica.** Escolher a codificação visual faz parte de entender o domínio.
- **Local-first é recurso de privacidade.** Para qualquer coisa que toque em dado de processo judicial, é o único padrão aceitável.
- **Duas camadas de teste, dois tipos de confiança.** Teste unitário confia na lógica; E2E confia na experiência.

É uma ferramenta pequena, e continua pequena de propósito. O projeto está na [página do pje-fluxo](projects-pje-fluxo-pt.html).

## Páginas Relacionadas

- Projeto: [pje-fluxo](projects-pje-fluxo-pt.html)
- A reconstrução do site que também veio dessa época de repositório: [Bem-vindo à Minha Nova Casa na Web](posts-bem-vindo-ao-meu-novo-site.html)
- [Meu currículo](resume-pt.html)
