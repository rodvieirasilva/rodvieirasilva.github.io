---
language: en
stream: posts
title: "XDEvolution: My Technical School TCC - a Video Rental System in C#/.NET (2010)"
slug: xdevolution-technical-school-tcc
date: 2026-12-10
tags: csharp, dotnet, winforms, sqlserver, tcc
description: The story behind XDEvolution, my 2010 technical-school TCC at ETEC Fernando Prestes - a video rental management system in C#/.NET 3.5 and SQL Server, built by the six-person SoftWar group and graded 10/10 - now published on GitHub.
---

In November 2010 I presented my TCC for the Computer Technician course at **ETEC Fernando Prestes**, in Sorocaba, and it got a **10/10**. Sixteen years later the source code is public on GitHub - [rodvieirasilva/xdevolution](https://github.com/rodvieirasilva/xdevolution) - and this post is the story behind it.

## The Project

XDEvolution (*Sistema de Controle de Vídeo Locadora*) is a desktop application to manage a video rental store: movie, customer and user registration, rentals, returns, deadlines and reports, backed by SQL Server. It was built by **Grupo SoftWar** - Andressa Camila Campos Soares, Bruna Cristina Berges, Bruno Cezar Schio, Guilherme Marques de Queiroz, Lelis Alves da Silva, and me - advised by Neucy D. Xavier Pinto and Neusa Camargo, and presented on 2010-11-29. The six of us are still friends: we keep in touch, even if distantly and less often than we would like. The group consented to publishing the project and its code.

## The Stack of 2010

- **C# on .NET Framework 3.5**, with a WinForms main application and a WPF flow/thumbnail component (`FlowComponent`).
- **SQL Server**, with typed DataSets and a separate database installer (`InstaladorSQLSERVER`).
- A Visual Studio solution with several projects, a manual database script, and the whole TCC document written in Word.

It is exactly what a 2010 desktop project looked like: no package manager, binaries committed to the repository, and a database connection string in a config file. The splash screen even slides its logo into place with a timer-driven animation, a little detail we were proud of at the time.

## The Screens

![XDEvolution splash screen over a dark background](/static/posts/xdevolution/cover.png)

![Main menu of the video rental system](/static/posts/xdevolution/menu.jpg)

*Main menu - the hub of the rental system.*

![Splash screen sliding across the desktop](/static/posts/xdevolution/splash.gif)

*The splash screen animation, reconstructed from the original image asset and the 12 px timer step in the code - the 2010 WinForms app cannot run here, so this is not a screen recording.*

![Movie registration screen with automatic data capture](/static/posts/xdevolution/filmes.jpg)

*Movie registration: the form that filled itself in from a movie page.*

![Customer registration screen](/static/posts/xdevolution/clientes.jpg)

*Customer registration - with webcam capture for the photo.*

*All screenshots extracted from the original TCC document.*

## The Hardest Part: Capturing Page Encoding

The piece I am still proudest of is `EncodingTools.cs`, a 500+ line utility that detects the encoding of a page before reading it. It uses the Windows **`IMultiLanguage` COM API** to score candidate code pages for a byte array, builds preference lists for streams (BOM-aware) and MIME content, and falls back to the system default when detection fails. On top of it, the app downloads a web page, detects its code page, converts the bytes to UTF-8 and then decodes HTML entities (`&#xE1;`, `&#225;` and friends) before scraping the data it needs.

In 2010 that was genuinely difficult: Brazilian pages mixed ISO-8859-1, Windows-1252, UTF-8 and HTML entities, and getting `ç`, `ã` or `é` wrong broke the whole import. That routine ended up being one of the most reusable pieces I ever wrote - I used it again in other jobs.

It also powered a feature that sounds obvious today: the movie registration form filled itself in. You pointed it at a movie page, it downloaded the HTML, captured the encoding, and scraped the original title, director, duration, year, studio and synopsis into the fields. In 2010, public movie databases and APIs were barely an idea - IMDb had no public API, and most Brazilian catalogs were ordinary web pages with no structure at all.

## What Still Impresses Me

Looking at it with 2026 eyes, some choices were better than a 2010 school project had any right to be:

- **A written test routine:** `Rotina Testes.txt` lists every CRUD flow, every foreign-key deletion case, permission checks, and even capacity tests - 10,000 movies with images, 5,000 movies with 1,000 images - with the measured load times recorded (and the failures noted honestly).
- **Full engineering documentation:** the TCC document has functional and non-functional requirements, DFD, DER, a data dictionary per entity, a schedule, and a UI specification.
- **A real client:** it was specified together with the owner of Master DVD, a family video rental store, after interviews and observation of the manual process it replaced.
- **The 2010 stack, used well:** Extreme Programming as the process, typed DataSets, a WPF component for thumbnails, Crystal Reports for the rental receipts and rankings, webcam capture for customer photos and movie covers, and a COM-level encoding detector.

## Publishing It in 2026

The code survived in an SVN repository on Assembla, one of the old projects I [rescued into a local archive](posts-rescuing-old-assembla-projects.html). To publish it, I kept the original four commits but rewrote the history with `git filter-branch`: database credentials were replaced with `CHANGE_ME` placeholders and the compiled `bin/`/`obj/` artifacts (which embedded copies of those strings) were removed from every revision. The repository now also has a README, mise tasks, a Gitleaks scan and a CI workflow.

A TCC is a strange artifact: it captures you at a specific moment, with the tools you had. Looking at it sixteen years later, the code is dated in the best way - and the 10/10 is still in the README.

## Related Pages

- Project: [XDEvolution](projects-xdevolution.html)
- My other TCCs: [FACENS - Framework for Building Compilers with Fuzzy Concepts](posts-framework-building-compilers-fuzzy-concepts.html) · [USP/Esalq MBA - IT Project Procurement](posts-it-project-procurement-startups-budget-constraints.html)
