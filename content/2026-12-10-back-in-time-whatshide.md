---
language: en
stream: posts
title: "Back in Time: WhatsHide (2016)"
slug: back-in-time-whatshide
date: 2026-12-10
extra:
  image: static/posts/covers/posts-back-in-time-whatshide.png
tags: history, chrome-extension, retro, javascript
description: A look at the very first commits of WhatsHide - a 2016 Manifest V2 Chrome extension built with jQuery and AngularJS, a tight polling loop, and a popup that works as a time capsule of that era.
---

Every modernization starts with reading the old code. Before rewriting WhatsHide this month, I spent time in its very first commits - and it is a time capsule, not because the code is exotic, but because it is exactly what a competent developer would have written with the tools of 2016.

## December 2016

The first commit (2016-12-09) contains only a LICENSE and this README:

> **whatsapphidechat** - Small plugin for chrome that hides whatsapp web chats that contain some specific word

The app arrived the same day: `manifest.json` (Manifest V2, name *Remove chats WhatsApp*, version 1.0), [`jquery-3.1.0.min.js`](https://jquery.com/), [`angular.min.js`](https://docs.angularjs.org/), a popup, and a content script called `filterdom.js`. Eight files, 531 lines - most of them the two libraries.

The manifest is a perfect specimen:

```json
"permissions": [
  "activeTab",
  "https://ajax.googleapis.com/",
  "storage"
]
```

I asked for permission to talk to `ajax.googleapis.com` in an extension that never calls it. And the content script matched `http://web.whatsapp.com/*`, `https://web.whatsapp.com/*`, `http://whatsapp.com/*` and `https://whatsapp.com/*` - four patterns, because in 2016 we were not sure which URL WhatsApp would settle on.

The popup was an AngularJS controller with a checkbox list:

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

## It Was Not a Solo Project

The git log from December 2016 shows three pull requests from `Lelisfx` - Lelis, my friend from the technical school and the SoftWar group - adding the Bootstrap layout, updating Bootstrap and Glyphicons, and writing the first bilingual code (the commit message says "requires refinement", which is honest). The first versions of WhatsHide were a group effort between people who had already spent years writing software together.

That is also why the project never really died: someone kept caring about it, even when the caring was just a class-name update.

## Nine Years of Minimal Maintenance

Over the years the extension gained a [Bootstrap 3](https://getbootstrap.com/) + [Glyphicons](https://glyphicons.com/) interface, bilingual support, and versions up to 1.6. It was never abandoned: it stayed alive on minimal maintenance. Whenever WhatsApp Web changed its chat markup, a small update to the class names it matched was enough to get it working again - which is why it kept its users until the present day.

The version lineage tells the story better than I could:

- **2016:** v1.0, Manifest V2, jQuery + AngularJS.
- **2019:** v1.5, fixes for WhatsApp Web's new markup.
- **2024 (January):** v2.0 moves to Manifest V3 - Chrome was finally forcing the issue.
- **2024 (December):** v2.2.
- **2026 (December):** v3.0 replaces the whole stack with Vite, TypeScript, Biome, tests and CI/CD.

The 2024 migration is the interesting one: Manifest V3 removed the simple background pages and tightened what an extension may do, so a project that had survived on small patches had to be rethought. It took another two years and a full rewrite to do it properly.

## Why It Is Worth Looking At

The first version was not embarrassing. It was the right code for the right moment: a small tool solving a concrete problem with the default tools of the era. And git kept it around, so the 2026 rewrite had a behavioral reference instead of a vague memory.

That is the real value of the old commit: it documents what the extension is supposed to do, in the most literal way possible - by doing it, badly, but doing it.

## Related Pages

- Project: [WhatsHide](projects-whatshide.html)
- Modernization: [Modernizing WhatsHide: From jQuery (2016) to a Zero-Dependency Manifest V3 Extension](posts-modernizing-whatshide-chrome-extension.html)
- The other time capsule: [Back in Time: Many Equations (2011 → 2020)](posts-back-in-time-manyequations.html)

## Links

- [TechTudo (2017): WhatsHide some temporariamente com conversas do WhatsApp Web](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml)
- WhatsHide: [GitHub](https://github.com/rodvieirasilva/whatshide) · [Chrome Web Store](https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews)
