---
language: pt
stream: posts
title: "Reescrevendo o Many Equations: do Angular 10 (2020) ao React 19 + TanStack (2026)"
slug: reescrevendo-many-equations-angular-para-react
date: 2026-12-10
extra:
  image: static/posts/covers/posts-reescrevendo-many-equations-angular-para-react.png
translates: posts-rewriting-many-equations-angular-to-react
tags: angular, react, typescript, firebase, vite
description: Por que deixei um app de equações em Angular 10 e Firebase 7 parado por seis anos, e como o reconstruí em React 19, Vite, TanStack, Firebase 13 e Tailwind v4 sem perder o modelo de dados legado do Firestore.
---

Em julho de 2020 criei um app Angular para gerenciar equações matemáticas: criar, editar, visualizar, buscar, calcular variáveis, plotar gráficos, entrar com login. Marquei a tag 1.0.0 em 05/09/2020 e parei. Seis anos depois, em dezembro de 2026, reescrevi tudo em React 19.

Esta é a história do Many Equations v2. A [página do projeto](projects-manyequations-pt.html) cobre os desafios técnicos em profundidade; este post fala do porquê e de como a reescrita aconteceu.

## O App de 2020

O primeiro commit (27/07/2020) é um scaffold do Angular CLI 10.0.3 com a stack completa daquele momento: Angular 10.0.x, Angular Material, Flex Layout, `@angular/fire` 6 com Firebase 7 (Auth e Realtime Database), [CKEditor 5](https://ckeditor.com/ckeditor-5/) para texto rico, CodeMirror 5 para o editor de fórmulas, ícones FontAwesome, busca com [Algolia](https://www.algolia.com/), [Karma](https://karma-runner.github.io/) para testes unitários e Protractor para ponta a ponta. As rotas eram o CRUD de equações (lista, formulário, visualização) mais login, cadastro, esqueci a senha e verificação de e-mail, com um `AuthGuard` na home.

Funcionava. Só ficou impossível de manter: o Angular lança uma major a cada seis meses, o Firebase teve versões com quebra de compatibilidade, o Protractor foi descontinuado e cada upgrade do Material mudava o tema outra vez. O custo de manter vivo crescia mais rápido do que o valor entregue.

## A Reescrita

Em 04/12/2026, um único commit trocou todo o front end: 445 arquivos, +17.565 / −10.278 linhas. A stack nova:

- **Framework:** React 19 + Vite, com TanStack Router para rotas baseadas em arquivos e TanStack Query para estado de servidor.
- **UI:** Tailwind CSS v4, KaTeX para fórmulas, Chart.js 4 para gráficos, TipTap 3 para texto rico, Fuse.js para busca local.
- **Dados:** Firebase 13 com Firestore (substituindo o par AngularFire/Realtime Database) — mantendo a exigência de custo zero no plano gratuito Spark.
- **Matemática:** mathjs 15, resolvendo variáveis sem `eval`.
- **Qualidade:** Vitest + Testing Library, Playwright, ESLint, Prettier, knip, jscpd e uma tarefa `mise run verify` que roda tudo.

A v2.0.0 foi marcada no mesmo dia, e a v2.1.0 cerca de uma hora e meia depois. O app está no ar em [manyequations.web.app](https://manyequations.web.app).

## O Contrato de Compatibilidade

Reescrever é fácil de errar quando o modelo de dados muda sem aviso. A restrição inegociável era manter os documentos existentes do Firestore funcionando: campos como `createAt`, `updateAt`, `author_uid`, `mathValue` e `variables[].toCalc` continuaram exatamente iguais. Títulos e descrições em vários idiomas foram codificados dentro dos campos de texto existentes com tags `<!-- lang:código -->`, em vez de migrar o schema. Só com esse contrato no lugar a UI pôde ser trocada com segurança.

Aí veio a parte boa: localização em EN/PT-BR/ES, modo offline por equação, curtidas e favoritas, URLs kebab-case, checagens WCAG 2.1 AA, testes E2E de celular e tablet, suporte a PWA, ferramentas WebMCP e 47 equações embutidas — incluindo 27 equações de física importadas do app Android original de 2011. O projeto já está vivo, de um jeito ou de outro, há 15 anos.

## A Arquitetura a que Chegamos

O código novo é pequeno o bastante para descrever num parágrafo:

- `src/routes` - rotas do TanStack Router baseadas em arquivos: autenticação (`sign-in`, `sign-up`, `forgot-password`, `verify-email`), `equations` (lista e detalhe), `equation` (visualização e formulário), mais home e about.
- `src/lib` - a lógica de verdade: `equations.ts` (repositório sobre o Firestore), `firebase.ts`, `i18n.ts`, `math-eval.ts`, `export-ai.ts` e `loose-label.ts`, cada um com o seu arquivo de teste.
- `src/hooks`, `src/components`, `src/types`, `src/data/demo-equations` - blocos de UI, tipos compartilhados e as equações embutidas que tornam o modo demo possível.

São 32 arquivos de teste entre unitários e de componente, rodando em Vitest 5 com Testing Library e cobertura v8, além do Playwright para os fluxos E2E. `VITE_DEMO_MODE=true` roda o app inteiro localmente com as equações embutidas e sem credenciais do Firebase - a diferença entre um repositório que qualquer pessoa testa em um minuto e um que precisa ser configurado antes.

## Os Detalhes que Tornaram a Troca Segura

O contrato de compatibilidade não era só nomes de campo. As regras e os índices do Firestore acompanhavam o modelo de dados (`firestore.rules`, `firestore.indexes.json`), então o cliente novo tinha que respeitar as mesmas regras de acesso que o antigo. Só a última peça - a matemática - ganhou um upgrade de verdade: o `mathjs` 15 avalia expressões com escopo e resolve variáveis sem `eval`, e o catálogo de unidades carrega 62 grandezas físicas e 63 unidades do SI.

A camada voltada para IA é a parte que em 2020 seria ficção científica: `public/llms.txt` para agentes LLM, JSON-LD do Schema.org `MathSolver` e `CreativeWork` em cada página de equação, exportação "Copiar como Markdown (IA)" e "Baixar JSON", e parâmetros de calculadora linkáveis (`/equations/quadratic-formula?a=1&b=-5&c=6`).

## O Que Aprendi

- **Reescrita precisa de contrato de compatibilidade**, ou vira um app novo com os dados do antigo.
- **Testes ponta a ponta são a especificação real.** Foi o que provou que os comportamentos antigos sobreviveram ao framework novo.
- **O framework importa menos que a camada de dados.** Manter o Firestore deixou a migração entediante do melhor jeito.
- **Seis anos de silêncio não são problema.** As equações estavam esperando; as ideias não envelheceram, só a ferramenta.

## Páginas Relacionadas

- Projeto: [Many Equations](projects-manyequations-pt.html)
- Voltando no tempo: [as primeiras versões do Many Equations](posts-voltando-no-tempo-manyequations.html)
- O WhatsHide passou pelo mesmo processo: [do jQuery ao Manifest V3](posts-modernizando-whatshide-extensao-chrome.html)
