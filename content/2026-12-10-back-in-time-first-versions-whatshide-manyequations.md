---
language: en
stream: posts
title: "Back in Time: The First Versions of WhatsHide (2016) and Many Equations (2020)"
slug: back-in-time-first-versions-whatshide-manyequations
date: 2026-12-10
tags: history, chrome-extension, angular, retro
description: A look at the very first commits of the two projects I modernized this month - a jQuery and AngularJS Manifest V2 WhatsApp extension from 2016 and an Angular 10 and Firebase 7 equation app from 2020.
---

Every modernization starts with reading the old code, and this month, before rewriting WhatsHide and Many Equations, I spent time in their very first commits. Both are time capsules - not because the code is exotic, but because it is exactly what a competent developer would have written with the tools of that year.

## WhatsHide: December 2016

The first commit (2016-12-09) contains only a LICENSE and this README:

> **whatsapphidechat** - Small plugin for chrome that hides whatsapp web chats that contain some specific word

The app arrived the same day: `manifest.json` (Manifest V2, name *Remove chats WhatsApp*, version 1.0), `jquery-3.1.0.min.js`, `angular.min.js`, a popup, and a content script called `filterdom.js`. The popup was an AngularJS controller with a checkbox list:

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

It was never abandoned, though: for years it stayed alive on minimal maintenance. Whenever WhatsApp Web changed its chat markup, a small update to the class names it matched was enough to get it working again - which is why it kept its users until the present day.

## Many Equations: July 2020

The first Many Equations commit (2020-07-27) is an Angular CLI 10.0.3 scaffold: Angular Material, Flex Layout, Firebase 7, CKEditor 5 (with its whole build folder checked in), CodeMirror 5, Karma, Protractor, and this routing table:

```ts
{ path: 'home', component: HomeComponent, canActivate: [AuthGuard] },
{ path: 'equation', component: EqListComponent },
{ path: 'equation/detail/:id', component: EqFormComponent },
{ path: 'equation/:id', component: EqViewComponent },
{ path: 'sign-in', component: SignInComponent },
```

A full CRUD app with authentication from a single `ng new` plus a few components. It was tagged 1.0.0 in September 2020 and then stayed untouched for six years.

Its history is actually older than the repository. Before the Angular app, Many Equations was an Android app: an Eclipse/Java project with `minSdk` 8, a single `ManyEquationsActivity` built around a `ViewFlipper`, Java models for `Equacao`, `Variavel`, `Categoria`, and `SubCategoria`, a hand-written `MathEvaluator`, and a Subversion repository hosted on Assembla. The SVN history runs from October to December 2011, and the APK was built on 2011-12-02. It began as an extracurricular class assignment, and its physics equations were imported into the web version in 2026.

So the real lineage is 2011 (Android) → 2020 (Angular) → 2026 (React).

## What the Snapshots Have in Common

- Both started as personal tools, built fast with the default stack of the time.
- WhatsHide stayed alive through small maintenance fixes whenever WhatsApp Web changed; Many Equations sat untouched for six years.
- Both were modernized in 2026 - and git made that possible: the old code was the behavioral reference for the rewrites.
- Neither first version was embarrassing. It was the right code for the right moment, and that is why it is worth looking at.

## Related Pages

- Project pages: [WhatsHide](projects-whatshide.html) and [Many Equations](projects-manyequations.html)
- Modernization posts: [WhatsHide: from jQuery to Manifest V3](posts-modernizing-whatshide-chrome-extension.html) · [Many Equations: from Angular to React](posts-rewriting-many-equations-angular-to-react.html)

## Links

- [TechTudo (2017): WhatsHide some temporariamente com conversas do WhatsApp Web](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml)
- WhatsHide: [GitHub](https://github.com/rodvieirasilva/whatshide) · [Chrome Web Store](https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews)
- Many Equations: [GitHub](https://github.com/rodvieirasilva/manyequations) · [manyequations.web.app](https://manyequations.web.app)
