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

XDEvolution (*Sistema de Controle de Vídeo Locadora*) is a desktop application to manage a video rental store: movie, customer and user registration, rentals, returns, deadlines and reports, backed by SQL Server. It was built by **Grupo SoftWar** - Andressa Camila Campos Soares, Bruna Cristina Berges, Bruno Cezar Schio, Guilherme Marques de Queiroz, Lelis Alves da Silva, and me - advised by Neucy D. Xavier Pinto and Neusa Camargo, and presented on 2010-11-29. The six of us are still friends: we keep in touch, even if distantly and less often than we would like.

## The Stack of 2010

- **C# on .NET Framework 3.5**, with a WinForms main application and a WPF flow/thumbnail component (`FlowComponent`).
- **SQL Server**, with typed DataSets and a separate database installer (`InstaladorSQLSERVER`).
- A Visual Studio solution with several projects, a manual database script, and the whole TCC document written in Word.

It is exactly what a 2010 desktop project looked like: no package manager, binaries committed to the repository, and a database connection string in a config file. The splash screen even slides its logo into place with a timer-driven animation, a little detail we were proud of at the time.

## The Hardest Part: Capturing Page Encoding

The piece I am still proudest of is `EncodingTools.cs`, a 500+ line utility that detects the encoding of a page before reading it. It uses the Windows **`IMultiLanguage` COM API** to score candidate code pages for a byte array, builds preference lists for streams (BOM-aware) and MIME content, and falls back to the system default when detection fails. On top of it, the app downloads a web page, detects its code page, converts the bytes to UTF-8 and then decodes HTML entities (`&#xE1;`, `&#225;` and friends) before scraping the data it needs.

In 2010 that was genuinely difficult: Brazilian pages mixed ISO-8859-1, Windows-1252, UTF-8 and HTML entities, and getting `ç`, `ã` or `é` wrong broke the whole import. That routine ended up being one of the most reusable pieces I ever wrote - I used it again in other jobs.

It also powered a feature that sounds obvious today: the movie registration form filled itself in. You pointed it at a movie page, it downloaded the HTML, captured the encoding, and scraped the original title, director, duration, year, studio and synopsis into the fields. In 2010, public movie databases and APIs were barely an idea - IMDb had no public API, and most Brazilian catalogs were ordinary web pages with no structure at all.

## Publishing It in 2026

The code survived in an SVN repository on Assembla, one of the old projects I [rescued into a local archive](posts-rescuing-old-assembla-projects.html). To publish it, I kept the original four commits but rewrote the history with `git filter-branch`: database credentials were replaced with `CHANGE_ME` placeholders and the compiled `bin/`/`obj/` artifacts (which embedded copies of those strings) were removed from every revision. The repository now also has a README, mise tasks, a Gitleaks scan and a CI workflow.

A TCC is a strange artifact: it captures you at a specific moment, with the tools you had. Looking at it sixteen years later, the code is dated in the best way - and the 10/10 is still in the README.

## Related Pages

- Project: [XDEvolution](projects-xdevolution.html)
- My other TCCs: [FACENS - Framework for Building Compilers with Fuzzy Concepts](posts-framework-building-compilers-fuzzy-concepts.html) · [USP/Esalq MBA - IT Project Procurement](posts-it-project-procurement-startups-budget-constraints.html)
