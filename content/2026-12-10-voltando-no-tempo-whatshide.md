---
language: pt
stream: posts
title: "Voltando no Tempo: WhatsHide (2016)"
slug: voltando-no-tempo-whatshide
date: 2026-12-10
extra:
  image: static/posts/covers/posts-voltando-no-tempo-whatshide.png
translates: posts-back-in-time-whatshide
tags: history, chrome-extension, retro, javascript
description: Um olhar sobre o primeiro commit do WhatsHide - uma extensão Chrome Manifest V2 de 2016 feita com jQuery e AngularJS, um laço de polling agressivo e um popup que funciona como cápsula do tempo daquela época.
---

Toda modernização começa lendo o código velho. Antes de reescrever o WhatsHide neste mês, passei um tempo nos primeiros commits - e ele é uma cápsula do tempo, não porque o código seja exótico, mas porque é exatamente o que um desenvolvedor competente escreveria com as ferramentas de 2016.

## Dezembro de 2016

O primeiro commit (09/12/2016) traz só uma LICENSE e este README:

> **whatsapphidechat** - Small plugin for chrome that hides whatsapp web chats that contain some specific word

A aplicação chegou no mesmo dia: `manifest.json` (Manifest V2, nome *Remove chats WhatsApp*, versão 1.0), [`jquery-3.1.0.min.js`](https://jquery.com/), [`angular.min.js`](https://docs.angularjs.org/), um popup e um content script chamado `filterdom.js`. O popup era um controller AngularJS com lista de checkboxes:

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

## O Que Veio Depois

Ao longo dos anos a extensão ganhou interface com [Bootstrap 3](https://getbootstrap.com/) e [Glyphicons](https://glyphicons.com/), suporte bilíngue e versões até a 1.6. Ela nunca foi abandonada: seguiu viva com manutenção mínima. Sempre que o WhatsApp Web mudava o markup das conversas, um pequeno ajuste nos nomes de classe que ela casava já a colocava de volta ao ar - e é por isso que ela manteve usuários até hoje. Em janeiro de 2024, a v2.0 migrou o manifest para a V3, e em dezembro de 2026 a v3.0 trocou a stack inteira por Vite, TypeScript e zero dependências em tempo de execução.

## Por Que Vale a Pena Olhar

A primeira versão não era vergonhosa. Era o código certo para o momento certo: uma ferramenta pequena resolvendo um problema concreto com as ferramentas padrão da época. E o git manteve tudo por lá, então a reescrita de 2026 teve uma referência de comportamento em vez de uma memória vaga.

## Páginas Relacionadas

- Projeto: [WhatsHide](projects-whatshide-pt.html)
- Modernização: [Modernizando o WhatsHide: do jQuery (2016) a uma extensão Manifest V3 sem dependências](posts-modernizando-whatshide-extensao-chrome.html)
- A outra cápsula do tempo: [Voltando no Tempo: Many Equations (2011 → 2020)](posts-voltando-no-tempo-manyequations.html)

## Links

- [TechTudo (2017): WhatsHide some temporariamente com conversas do WhatsApp Web](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml)
- WhatsHide: [GitHub](https://github.com/rodvieirasilva/whatshide) · [Chrome Web Store](https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews)
