---
language: en
title: XDEvolution
slug: xdevolution
date: 2026-11-26
tags: csharp, dotnet, winforms, sqlserver, tcc
description: Video rental management system in C#/.NET 3.5 and SQL Server - my 2010 technical-school TCC at ETEC Fernando Prestes (score 10/10), built by the SoftWar group and now published on GitHub with sanitized history.
extra:
  language: C#
  repo_url: https://github.com/rodvieirasilva/xdevolution
  image: static/projects/xdevolution.png
  technologies: ["C#", ".NET Framework 3.5", "WinForms", "WPF", "SQL Server"]
  featured: false
---

**XDEvolution** is a desktop application to manage a video rental store: movie, customer and user registration, rentals, returns, deadlines and reports, backed by SQL Server. It was my **TCC for the Computer Technician course at ETEC Fernando Prestes** (Sorocaba), presented on 2010-11-29 and graded **10/10**.

## The Project

- **Grupo SoftWar:** Andressa Camila Campos Soares, Bruna Cristina Berges, Bruno Cezar Schio, Guilherme Marques de Queiroz, Lelis Alves da Silva, and me (Rodrigo Vieira da Silva).
- **Advisors:** Neucy D. Xavier Pinto and Neusa Camargo.
- **Stack:** C# on .NET Framework 3.5, a WinForms main app with a WPF flow/thumbnail component, SQL Server persistence with typed DataSets, and a dedicated database installer.

## Highlights

- **Full rental workflow:** movies, customers, rentals, returns, late fees, and reports.
- **Page encoding capture:** a 500+ line `EncodingTools` utility built on the Windows `IMultiLanguage` COM API to detect the code page of downloaded pages, convert them to UTF-8, and decode HTML entities - a genuinely hard problem in 2010 that I reused in later jobs.
- **A written test routine:** CRUD flows, foreign-key deletion cases, permission checks, and capacity tests (10,000 movies with images), with the measured load times recorded.
- **Real engineering artifacts:** requirements, DFD, DER, data dictionary and a schedule in the TCC document, specified with an actual client (Master DVD).
- **Webcam capture in 2010:** customer, dependent and user photos - and movie covers - captured straight from the camera in the registration forms, with a file picker as fallback.
- **Preserved history, sanitized:** the original SVN commits were rescued from Assembla and rewritten to remove database credentials and build artifacts before publication.

## Related Post

- [XDEvolution: My Technical School TCC - a Video Rental System in C#/.NET (2010)](posts-xdevolution-technical-school-tcc.html)
