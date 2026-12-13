---
language: en
stream: posts
title: "XDEvolution: My Technical School TCC - a Video Rental System in C#/.NET (2010)"
slug: xdevolution-technical-school-tcc
date: 2026-12-10
extra:
  mermaid: true
tags: csharp, dotnet, winforms, sqlserver, tcc
description: The story behind XDEvolution, my 2010 technical-school TCC at ETEC Fernando Prestes - a video rental management system in C#/.NET 3.5 and SQL Server, built by the six-person SoftWar group and graded 10/10 - now published on GitHub, sixteen years later.
---

In November 2010, six of us stood in front of a panel at **ETEC Fernando Prestes**, in Sorocaba, to defend a video rental system called XDEvolution. C#/.NET 3.5, WinForms, SQL Server, and a lot of nerve. We got a **10/10**. I remember the grade better than the presentation. What I did not expect is that sixteen years later I would be reading that code again - and that the hardest part of publishing it would be deciding how much of 2010 to keep.

The source code is public now at [rodvieirasilva/xdevolution](https://github.com/rodvieirasilva/xdevolution). This is the story behind it.

## The client was real

XDEvolution (*Sistema de Controle de Vídeo Locadora*) was not a made-up exercise. We specified it together with the owner of **Master DVD**, a family video rental store in Tapiraí, São Paulo, after interviews and hours of watching the counter. The store ran on Excel spreadsheets, Word documents and handwritten rental notes. A late customer meant digging through paper. Our job was to replace that with something a clerk who had never used a computer could run on a Tuesday afternoon.

That constraint shaped everything: big buttons, obvious flows, a registration form that does not punish slow typing, reports for the end of the day.

## Six people, one stack

The **SoftWar** group was Andressa Camila Campos Soares, Bruna Cristina Berges, Bruno Cezar Schio, Guilherme Marques de Queiroz, Lelis Alves da Silva and me. Neucy D. Xavier Pinto and Neusa Camargo advised us, and Renata Alves L. Brosco coordinated the course. We ran Extreme Programming as our process, which in 2010 meant short iterations, a detailed schedule and a lot of paper.

The stack was very 2010: a WinForms main application, a WPF component for movie thumbnails (`FlowComponent`), typed DataSets over SQL Server, a separate database installer (`InstaladorSQLSERVER`), Crystal Reports for rental receipts and rankings, and webcam capture for customer photos and movie covers. No package manager, binaries committed to the repository, a connection string in `app.config`. The splash screen slid its logo into place with a timer - 12 pixels per tick - and we were genuinely proud of it.

![Main menu of the video rental system](/static/posts/xdevolution/menu.jpg)

*Main menu - the hub of the rental system.*

## The hardest part: guessing a page's encoding

The piece I am still proudest of is `EncodingTools.cs`, a 500+ line utility that detects the encoding of a page before reading it. It uses the Windows **`IMultiLanguage` COM API** to score candidate code pages for a byte array, builds preference lists for streams (BOM-aware) and MIME content, and falls back to the system default when detection fails. On top of it, the application downloads a web page, detects its code page, converts the bytes to UTF-8, decodes HTML entities (`&#xE1;`, `&#225;` and friends), and only then scrapes the data it needs.

In 2010 this was genuinely hard. Brazilian pages mixed ISO-8859-1, Windows-1252, UTF-8 and HTML entities, and getting `ç`, `ã` or `é` wrong broke the whole import. I reused that routine in later jobs; it is one of the most reusable pieces of code I ever wrote.

It also powered the feature I would demo first today: the movie registration form filled itself in. You pasted the URL of a movie page and the form got the original title, director, duration, year, studio and synopsis. In 2010 there was no IMDb API and most Brazilian catalogs were unstructured HTML - so the encoding detector was the difference between "it works" and "it works only on some sites".

![Movie registration screen with automatic data capture](/static/posts/xdevolution/filmes.jpg)

*Movie registration: the form that filled itself in from a movie page.*

## The tests nobody asked for

A school project does not have to ship a test routine. Ours did. `Rotina Testes.txt` lists every CRUD flow, every foreign-key deletion case, permission checks, and capacity tests - 10,000 movies with images, 5,000 movies with 1,000 images - with the measured load times recorded. The failures are recorded too, with the honesty of people who had no idea a grade could depend on it.

The TCC document tells the same story in prose: functional and non-functional requirements, DFD, DER, a data dictionary per entity, a schedule, UI specifications and a user manual. Reading it now feels like meeting a younger version of myself who was far more organized than I remembered.

![Customer registration screen](/static/posts/xdevolution/clientes.jpg)

*Customer registration - with webcam capture for the photo.*

## The group that outlived the project

Here is the part that does not fit in a GitHub README. We graduated and scattered: jobs, cities, families. But the six of us never really dissolved. Our group chat has been running since 2014, and it holds the whole arc - the early years of comparing salaries and career paths, the jokes about the method names in the old code, the reunion plans that kept slipping.

```mermaid
flowchart TD
    A[2010 - TCC presented] --> B[2014 - group chat]
    B --> C[2015 - hunting the sources]
    C --> D[2024 - reunion]
    D --> E[2026 - public repo]
```

In 2015, one of us went looking for the XDEvolution sources and asked the group whether anyone still had a copy. We dug through the old project together, laughing at our own naming conventions. Nobody could have predicted that a decade later it would be on GitHub with CI.

We tried to meet for years - movies, dinners, "next month". In April 2024 we finally did, in Sorocaba. For some of us it had been fourteen years since the last hug. The conversation picked up exactly where it stopped, which is the only real test of a friendship. The group chat is still alive today.

All six of us agreed to publish the project and its code.

## Publishing it in 2026

The code survived on an SVN repository at Assembla - one of the old projects I [rescued into a local archive](posts-rescuing-old-assembla-projects.html). To publish it, I kept the four original commits and rewrote the history with `git filter-branch`: database credentials became `CHANGE_ME` placeholders, and the compiled `bin/`/`obj/` artifacts (which embedded copies of those strings) were removed from every revision. The repository now has a README, mise tasks, a Gitleaks scan and a CI workflow, plus the TCC document converted to Markdown.

I also regenerated the screenshots and the splash GIF from the original TCC document, since the 2010 app cannot run here - the GIF is a reconstruction of the animation, not a screen recording.

![Splash screen sliding across the desktop](/static/posts/xdevolution/splash-window.gif)

*The splash animation, reconstructed from the original image asset and the 12 px timer step in the code.*

## What I learned

- **Constraints are a feature.** A clerk who has never used a computer is a better spec than any requirements template.
- **The hard part is rarely the feature.** The auto-fill form looked simple; underneath it were 500 lines of encoding detection.
- **Write the tests even when nobody asks.** The capacity numbers in `Rotina Testes.txt` are why I still trust that data layer.
- **Code ages; people do not.** The stack is dated in the best way. The friendship is not dated at all.

Sixteen years later, the 10/10 is still in the README. The rest is in the group chat.

## Related Pages

- Project: [XDEvolution](projects-xdevolution.html)
- The rescue: [Rescuing old Assembla projects](posts-rescuing-old-assembla-projects.html)
- Another blast from the past: [CityBusca, my scientific initiation Android app](posts-citybusca-scientific-initiation-android.html)
- My other TCCs: [FACENS - Framework for Building Compilers with Fuzzy Concepts](posts-framework-building-compilers-fuzzy-concepts.html) · [USP/Esalq MBA - IT Project Procurement](posts-it-project-procurement-startups-budget-constraints.html)
- [My resume](resume.html)
