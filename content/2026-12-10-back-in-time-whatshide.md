---
language: en
stream: posts
title: "Back in Time: WhatsHide (2016)"
slug: back-in-time-whatshide
date: 2026-12-10
extra:
  image: static/posts/covers/posts-back-in-time-whatshide.png
tags: history, chrome-extension, retro, javascript
description: A look at the very first commit of WhatsHide - a 2016 Manifest V2 Chrome extension built with jQuery and AngularJS, a tight polling loop, and a popup that works as a time capsule of that era.
---

Every modernization starts with reading the old code. Before rewriting WhatsHide this month, I spent time in its very first commits - and it is a time capsule, not because the code is exotic, but because it is exactly what a competent developer would have written with the tools of 2016.

## December 2016

The first commit (2016-12-09) contains only a LICENSE and this README:

> **whatsapphidechat** - Small plugin for chrome that hides whatsapp web chats that contain some specific word

The app arrived the same day: `manifest.json` (Manifest V2, name *Remove chats WhatsApp*, version 1.0), [`jquery-3.1.0.min.js`](https://jquery.com/), [`angular.min.js`](https://docs.angularjs.org/), a popup, and a content script called `filterdom.js`. The popup was an AngularJS controller with a checkbox list:

```html
<li ng-repeat="word in popupController.words track by $index">
  <label class="checkbox">
    <input type="checkbox" ng-model="word.active" ng-click="popupController.saveChanges()">
  </label>
</li>
```

And the content script was a tight polling loop:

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

Every 100 ms it re-read the keyword list from `chrome.storage.sync`, scanned every `.chat` node, and hid the matching ones by walking two levels up the DOM. No observer, no tests, no build step - and it worked well enough to be featured on [TechTudo](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml) in 2017.

## What Happened After

Over the years the extension gained a [Bootstrap 3](https://getbootstrap.com/) + [Glyphicons](https://glyphicons.com/) interface, bilingual support, and versions up to 1.6. It was never abandoned: it stayed alive on minimal maintenance. Whenever WhatsApp Web changed its chat markup, a small update to the class names it matched was enough to get it working again - which is why it kept its users until the present day. In January 2024, v2.0 moved the manifest to Manifest V3, and in December 2026, v3.0 replaced the whole stack with Vite, TypeScript, and zero runtime dependencies.

## Why It Is Worth Looking At

The first version was not embarrassing. It was the right code for the right moment: a small tool solving a concrete problem with the default tools of the era. And git kept it around, so the 2026 rewrite had a behavioral reference instead of a vague memory.

## Related Pages

- Project: [WhatsHide](projects-whatshide.html)
- Modernization: [Modernizing WhatsHide: From jQuery (2016) to a Zero-Dependency Manifest V3 Extension](posts-modernizing-whatshide-chrome-extension.html)
- The other time capsule: [Back in Time: Many Equations (2011 → 2020)](posts-back-in-time-manyequations.html)

## Links

- [TechTudo (2017): WhatsHide some temporariamente com conversas do WhatsApp Web](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml)
- WhatsHide: [GitHub](https://github.com/rodvieirasilva/whatshide) · [Chrome Web Store](https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews)
