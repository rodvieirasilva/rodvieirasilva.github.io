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
description: Um olhar sobre os primeiros commits do WhatsHide - uma extensão Chrome Manifest V2 de 2016 feita com jQuery e AngularJS, um laço de polling apertado e um popup que funciona como cápsula do tempo da época.
---

Toda modernização começa lendo o código velho. Antes de reescrever o WhatsHide neste mês, passei um tempo nos primeiros commits - e ele é uma cápsula do tempo, não porque o código seja exótico, mas porque é exatamente o que um desenvolvedor competente teria escrito com as ferramentas de 2016.

## Dezembro de 2016

O primeiro commit (09/12/2016) tem só uma LICENSE e este README:

> **whatsapphidechat** - Small plugin for chrome that hides whatsapp web chats that contain some specific word

O app chegou no mesmo dia: `manifest.json` (Manifest V2, nome *Remove chats WhatsApp*, versão 1.0), [`jquery-3.1.0.min.js`](https://jquery.com/), [`angular.min.js`](https://docs.angularjs.org/), um popup e um content script chamado `filterdom.js`. Oito arquivos, 531 linhas - a maioria delas das duas bibliotecas.

O manifest é um exemplar perfeito:

```json
"permissions": [
  "activeTab",
  "https://ajax.googleapis.com/",
  "storage"
]
```

Pedi permissão para acessar `ajax.googleapis.com` numa extensão que nunca chama esse domínio. E o content script casava com `http://web.whatsapp.com/*`, `https://web.whatsapp.com/*`, `http://whatsapp.com/*` e `https://whatsapp.com/*` - quatro padrões, porque em 2016 a gente não tinha certeza em qual URL o WhatsApp ia parar.

O popup era um controller AngularJS com uma lista de checkboxes:

```html
<li ng-repeat="word in popupController.words track by $index">
  <label class="checkbox">
    <input type="checkbox" ng-model="word.active" ng-click="popupController.saveChanges()">
  </label>
</li>
```

E o content script era um laço de polling apertado:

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

A cada 100 ms ele relia a lista de palavras do `chrome.storage.sync`, varria todos os nós `.chat` e escondia os que davam match subindo dois níveis no DOM. Sem observer, sem testes, sem build - e funcionava bem o suficiente para aparecer no [TechTudo](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml) em 2017.

## Não era projeto solo

O log de dezembro de 2016 mostra três pull requests de `Lelisfx` - o Lelis, meu amigo do curso técnico e do grupo SoftWar - adicionando o layout Bootstrap, atualizando Bootstrap e Glyphicons e escrevendo o primeiro código bilíngue (a mensagem do commit diz "requer refinamento", o que é honesto). As primeiras versões do WhatsHide foram um esforço coletivo de gente que já escrevia software junto havia anos.

É também por isso que o projeto nunca morreu de verdade: alguém continuou se importando, mesmo quando o cuidado era só atualizar um nome de classe.

## Nove anos de manutenção mínima

Com os anos, a extensão ganhou interface com [Bootstrap 3](https://getbootstrap.com/) e [Glyphicons](https://glyphicons.com/), suporte bilíngue e versões até a 1.6. Nunca foi abandonada: sobreviveu de manutenção mínima. Sempre que o WhatsApp Web mudava o markup dos chats, um ajuste pequeno nos nomes de classe bastava para voltar a funcionar - e foi assim que ela manteve usuários até hoje.

A linhagem de versões conta a história melhor do que eu:

- **2016:** v1.0, Manifest V2, jQuery + AngularJS.
- **2019:** v1.5, correções para o novo markup do WhatsApp Web.
- **2024 (janeiro):** v2.0 migra para Manifest V3 - o Chrome finalmente forçou a questão.
- **2024 (dezembro):** v2.2.
- **2026 (dezembro):** v3.0 troca toda a stack por Vite, TypeScript, Biome, testes e CI/CD.

A migração de 2024 é a mais interessante: o Manifest V3 acabou com as páginas de background simples e apertou o que uma extensão pode fazer, então um projeto que sobrevivia de patches pequenos precisou ser repensado. Levou mais dois anos e uma reescrita completa para fazer isso direito.

## Por Que Vale a Pena Olhar

A primeira versão não era vergonhosa. Era o código certo para o momento certo: uma ferramenta pequena resolvendo um problema concreto com as ferramentas padrão da época. E o git guardou tudo, então a reescrita de 2026 teve uma referência de comportamento em vez de uma memória vaga.

Esse é o valor real do commit antigo: ele documenta o que a extensão deveria fazer da forma mais literal possível - fazendo, mal, mas fazendo.

## Páginas Relacionadas

- Projeto: [WhatsHide](projects-whatshide-pt.html)
- Modernização: [Modernizando o WhatsHide: do jQuery (2016) a uma extensão Manifest V3 sem dependências](posts-modernizando-whatshide-extensao-chrome.html)
- A outra cápsula do tempo: [Voltando no Tempo: Many Equations (2011 → 2020)](posts-voltando-no-tempo-manyequations.html)

## Links

- [TechTudo (2017): WhatsHide some temporariamente com conversas do WhatsApp Web](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml)
- WhatsHide: [GitHub](https://github.com/rodvieirasilva/whatshide) · [Chrome Web Store](https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews)
