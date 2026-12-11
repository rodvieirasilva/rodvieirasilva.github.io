---
language: en
stream: posts
title: "Back in Time: Many Equations (2011 → 2020)"
slug: back-in-time-manyequations
date: 2026-12-10
extra:
  image: static/posts/covers/posts-back-in-time-manyequations.png
tags: history, android, angular, firebase, retro
description: From a 2011 Eclipse/Java Android app built as a class assignment to an Angular 10 and Firebase 7 web app in 2020 - the first versions of Many Equations, before the 2026 React rewrite.
---

Every modernization starts with reading the old code. Before rewriting Many Equations this month, I spent time in its first versions - and its history is older and stranger than the GitHub repository suggests.

## The First Web Version: July 2020

The first commit (2020-07-27) is an Angular CLI 10.0.3 scaffold with the full stack of that moment: Angular 10.0.x, Angular Material, Flex Layout, `@angular/fire` 6 with Firebase 7 (Auth and Realtime Database), [CKEditor 5](https://ckeditor.com/ckeditor-5/) for rich text, CodeMirror 5 for the math editor, FontAwesome icons, [Algolia](https://www.algolia.com/) search, [Karma](https://karma-runner.github.io/) for unit tests, and Protractor for end-to-end tests. The routes were an equation CRUD (list, form, view) plus sign in, sign up, forgot password, and email verification, with an `AuthGuard` in front of the home page:

```ts
{ path: 'home', component: HomeComponent, canActivate: [AuthGuard] },
{ path: 'equation', component: EqListComponent },
{ path: 'equation/detail/:id', component: EqFormComponent },
{ path: 'equation/:id', component: EqViewComponent },
{ path: 'sign-in', component: SignInComponent },
```

A full CRUD app with authentication from a single `ng new` plus a few components. It was tagged 1.0.0 on 2020-09-05 and then stayed untouched for six years.

## The Real Beginning: 2011, Android

Before the Angular app, Many Equations was an Android app: an Eclipse/Java project with `minSdk` 8, a single `ManyEquationsActivity` built around a `ViewFlipper`, Java models for `Equacao`, `Variavel`, `Categoria`, and `SubCategoria`, a hand-written `MathEvaluator`, and a Subversion repository hosted on [Assembla](https://www.assembla.com/). The SVN history runs from October to December 2011, and the APK was built on 2011-12-02. It began as an extracurricular activity, presented and praised at [FACENS](https://facens.br/), the college where I studied Computer Engineering.

## The Lineage

- **2011:** Android app in Eclipse/Java (SVN on Assembla)
- **2020:** Angular 10 + Firebase 7 web app on GitHub
- **2026:** React 19 + Vite + TanStack + Firebase 13 rewrite

The physics equations from the Android app were imported into the web version in 2026, closing the circle between the three eras.

## Why It Is Worth Looking At

The 2020 scaffold was not embarrassing either. It was the default stack of its moment, assembled in a day, and it worked. What killed it was not bad code - it was the maintenance cost of an entire ecosystem moving forward while the project stayed still.

## Related Pages

- Project: [Many Equations](projects-manyequations.html)
- Modernization: [Rewriting Many Equations: From Angular 10 (2020) to React 19 and TanStack (2026)](posts-rewriting-many-equations-angular-to-react.html)
- The other time capsule: [Back in Time: WhatsHide (2016)](posts-back-in-time-whatshide.html)

## Links

- Many Equations: [GitHub](https://github.com/rodvieirasilva/manyequations) · [manyequations.web.app](https://manyequations.web.app)
