---
language: pt
stream: posts
title: "Voltando no Tempo: as Primeiras Versões do WhatsHide (2016) e do Many Equations (2020)"
slug: voltando-no-tempo-primeiras-versoes-whatshide-manyequations
date: 2026-12-10
translates: posts-back-in-time-first-versions-whatshide-manyequations
tags: history, chrome-extension, angular, retro
description: Um olhar sobre os primeiros commits dos dois projetos que modernizei neste mês - uma extensão de WhatsApp em jQuery e AngularJS com Manifest V2, de 2016, e um app de equações em Angular 10 e Firebase 7, de 2020.
---

Toda modernização começa lendo o código velho - e, neste mês, antes de reescrever o WhatsHide e o Many Equations, passei um tempo nos primeiros commits dos dois. Ambos são cápsulas do tempo: não porque o código seja exótico, mas porque é exatamente o que um desenvolvedor competente escreveria com as ferramentas daquele ano.

## WhatsHide: Dezembro de 2016

O primeiro commit (09/12/2016) traz só uma LICENSE e este README:

> **whatsapphidechat** - Small plugin for chrome that hides whatsapp web chats that contain some specific word

A aplicação chegou no mesmo dia: `manifest.json` (Manifest V2, nome *Remove chats WhatsApp*, versão 1.0), `jquery-3.1.0.min.js`, `angular.min.js`, um popup e um content script chamado `filterdom.js`. O popup era um controller AngularJS com lista de checkboxes:

```html
<li ng-repeat="word in popupController.words track by $index">
  <label class="checkbox">
    <input type="checkbox" ng-model="word.active" ng-click="popupController.saveChanges()">
  </label>
</li>
```

E o content script era um laço de polling agressivo:

```js
setTimeout(continueExecution, 100);

function percorrerChats(index) {
  var el = $(this);
  str = el.html();

  if (containsAny(str, substrings)) {
    el.parent().parent().hide();
  }
}
```

A cada 100 ms ele relia a lista de palavras-chave do `chrome.storage.sync`, varria todos os nós `.chat` e escondia os que casavam subindo dois níveis no DOM. Sem observer, sem testes, sem build - e funcionou bem o suficiente para virar destaque no [TechTudo](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml) em 2017.

Ele nunca foi abandonado, porém: por anos seguiu vivo com manutenção mínima. Sempre que o WhatsApp Web mudava o markup das conversas, um pequeno ajuste nos nomes de classe que ele casava já o colocava de volta ao ar - e é por isso que ele manteve usuários até hoje.

## Many Equations: Julho de 2020

O primeiro commit do Many Equations (27/07/2020) é um scaffold do Angular CLI 10.0.3: Angular Material, Flex Layout, Firebase 7, CKEditor 5 (com a pasta de build inteira versionada), CodeMirror 5, Karma, Protractor e esta tabela de rotas:

```ts
{ path: 'home', component: HomeComponent, canActivate: [AuthGuard] },
{ path: 'equation', component: EqListComponent },
{ path: 'equation/detail/:id', component: EqFormComponent },
{ path: 'equation/:id', component: EqViewComponent },
{ path: 'sign-in', component: SignInComponent },
```

Um CRUD completo com autenticação a partir de um `ng new` e alguns componentes. A tag 1.0.0 veio em setembro de 2020, e o repositório ficou seis anos parado.

Na verdade, a história é mais antiga que o repositório. Antes do app Angular, o Many Equations era um app Android: um projeto Eclipse/Java com `minSdk` 8, uma única `ManyEquationsActivity` em volta de um `ViewFlipper`, modelos Java `Equacao`, `Variavel`, `Categoria` e `SubCategoria`, um `MathEvaluator` escrito à mão e um repositório Subversion hospedado no Assembla. O histórico do SVN vai de outubro a dezembro de 2011, e o APK foi compilado em 02/12/2011. Ele começou como uma atividade extraclasse, e suas equações de física foram importadas para a versão web em 2026.

A linhagem real, então, é 2011 (Android) → 2020 (Angular) → 2026 (React).

## O Que as Duas Fotos Têm em Comum

- Os dois começaram como ferramentas pessoais, feitas rápido com a stack padrão da época.
- O WhatsHide seguiu vivo com pequenos ajustes sempre que o WhatsApp Web mudava; o Many Equations ficou seis anos parado.
- Os dois foram modernizados em 2026 - e o git tornou isso possível: o código antigo foi a referência de comportamento das reescritas.
- Nenhuma das primeiras versões era vergonhosa. Era o código certo para o momento certo, e é por isso que vale a pena olhar para ele.

## Páginas Relacionadas

- Páginas dos projetos: [WhatsHide](projects-whatshide-pt.html) e [Many Equations](projects-manyequations-pt.html)
- Posts de modernização: [WhatsHide: do jQuery ao Manifest V3](posts-modernizando-whatshide-extensao-chrome.html) · [Many Equations: do Angular ao React](posts-reescrevendo-many-equations-angular-para-react.html)

## Links

- [TechTudo (2017): WhatsHide some temporariamente com conversas do WhatsApp Web](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml)
- WhatsHide: [GitHub](https://github.com/rodvieirasilva/whatshide) · [Chrome Web Store](https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews)
- Many Equations: [GitHub](https://github.com/rodvieirasilva/manyequations) · [manyequations.web.app](https://manyequations.web.app)
