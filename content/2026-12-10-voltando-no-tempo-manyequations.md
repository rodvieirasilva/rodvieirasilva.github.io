---
language: pt
stream: posts
title: "Voltando no Tempo: Many Equations (2011 → 2020)"
slug: voltando-no-tempo-manyequations
date: 2026-12-10
extra:
  image: static/posts/covers/posts-voltando-no-tempo-manyequations.png
translates: posts-back-in-time-manyequations
tags: history, android, angular, firebase, retro
description: De um app Android em Eclipse/Java de 2011 feito como atividade de aula a um app web Angular 10 e Firebase 7 em 2020 - as primeiras versões do Many Equations, antes da reescrita em React de 2026.
---

Toda modernização começa lendo o código velho. Antes de reescrever o Many Equations neste mês, passei um tempo nas primeiras versões - e a história dele é mais antiga e mais estranha do que o repositório do GitHub sugere.

## A Primeira Versão Web: Julho de 2020

O primeiro commit (27/07/2020) é um scaffold do Angular CLI 10.0.3 com a stack completa daquele momento: Angular 10.0.x, Angular Material, Flex Layout, `@angular/fire` 6 com Firebase 7 (Auth e Realtime Database), [CKEditor 5](https://ckeditor.com/ckeditor-5/) para texto rico, CodeMirror 5 para o editor de fórmulas, ícones FontAwesome, busca com [Algolia](https://www.algolia.com/), [Karma](https://karma-runner.github.io/) para testes unitários e Protractor para ponta a ponta. As rotas eram o CRUD de equações (lista, formulário, visualização) mais login, cadastro, esqueci a senha e verificação de e-mail, com um `AuthGuard` na home:

```ts
{ path: 'home', component: HomeComponent, canActivate: [AuthGuard] },
{ path: 'equation', component: EqListComponent },
{ path: 'equation/detail/:id', component: EqFormComponent },
{ path: 'equation/:id', component: EqViewComponent },
{ path: 'sign-in', component: SignInComponent },
```

Um CRUD completo com autenticação a partir de um `ng new` e alguns componentes. A tag 1.0.0 veio em 05/09/2020, e o repositório ficou seis anos parado.

## O Verdadeiro Começo: 2011, Android

Antes do app Angular, o Many Equations era um app Android: um projeto Eclipse/Java com `minSdk` 8, uma única `ManyEquationsActivity` em volta de um `ViewFlipper`, modelos Java `Equacao`, `Variavel`, `Categoria` e `SubCategoria`, um `MathEvaluator` escrito à mão e um repositório Subversion hospedado no [Assembla](https://www.assembla.com/). O histórico do SVN vai de outubro a dezembro de 2011, e o APK foi compilado em 02/12/2011. Ele começou como uma atividade extraclasse, apresentada e elogiada na [FACENS](https://facens.br/), a faculdade onde fiz Engenharia da Computação.

## A Linhagem

- **2011:** app Android em Eclipse/Java (SVN no Assembla)
- **2020:** app web Angular 10 + Firebase 7 no GitHub
- **2026:** reescrita em React 19 + Vite + TanStack + Firebase 13

As equações de física do app Android foram importadas para a versão web em 2026, fechando o ciclo entre as três eras.

## Por Que Vale a Pena Olhar

O scaffold de 2020 também não era vergonhoso. Era a stack padrão do seu momento, montada em um dia, e funcionava. O que o derrubou não foi código ruim - foi o custo de manter um projeto parado enquanto um ecossistema inteiro avançava.

## Páginas Relacionadas

- Projeto: [Many Equations](projects-manyequations-pt.html)
- Modernização: [Reescrevendo o Many Equations: do Angular 10 (2020) ao React 19 + TanStack (2026)](posts-reescrevendo-many-equations-angular-para-react.html)
- A outra cápsula do tempo: [Voltando no Tempo: WhatsHide (2016)](posts-voltando-no-tempo-whatshide.html)

## Links

- Many Equations: [GitHub](https://github.com/rodvieirasilva/manyequations) · [manyequations.web.app](https://manyequations.web.app)
