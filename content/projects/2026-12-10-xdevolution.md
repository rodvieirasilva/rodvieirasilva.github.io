---
language: en
title: XDEvolution
slug: xdevolution
date: 2026-11-26
tags: csharp, dotnet, winforms, sqlserver, tcc
description: Video rental management system in C#/.NET 3.5 and SQL Server - my 2010 technical-school TCC at ETEC Fernando Prestes (score 10/10), built by the SoftWar group and now published on GitHub with sanitized history.
extra:
  archived: true
  since: "2010"
  language: C#
  repo_url: https://github.com/rodvieirasilva/xdevolution
  image: static/projects/xdevolution.png
  technologies: ["C#", ".NET Framework 3.5", "WinForms", "WPF", "SQL Server"]
  featured: false
---

**XDEvolution** is a desktop application to manage a video rental store - movie, customer and user registration, rentals, returns, deadlines, late fees and reports - backed by SQL Server. It was my **TCC for the Computer Technician course at ETEC Fernando Prestes** (Sorocaba), presented on 2010-11-29 and graded **10/10**. Sixteen years later the source code, the TCC document and its sanitized history are public on GitHub.

## What it does

- **Full rental workflow:** movie, customer, dependent and user registration; rentals, returns, deadlines and late fees; end-of-day reports.
- **Automatic movie data capture:** paste a movie page URL and the form fills in original title, director, duration, year, studio and synopsis - powered by a custom page-encoding detector.
- **Webcam capture:** customer, dependent and user photos, plus movie covers, straight from the camera in the registration forms, with a file picker as fallback.
- **Reports and rankings:** Crystal Reports for rental receipts and most-rented lists.
- **Administration and deployment:** permission levels, a dedicated SQL Server installer and the database creation script.

## Under the hood

- C# on .NET Framework 3.5: WinForms main application with a WPF flow/thumbnail component (`FlowComponent`).
- SQL Server persistence with typed DataSets; connection strings replaced by `CHANGE_ME` placeholders before publication.
- `EncodingTools`: 500+ lines built on the Windows `IMultiLanguage` COM API - code-page scoring for byte arrays, BOM-aware stream preferences, MIME content preferences, system-default fallback, UTF-8 conversion and HTML entity decoding.
- Extreme Programming as the process, with a written test routine covering CRUD flows, foreign-key deletion cases, permission checks and capacity tests (10,000 movies with images) with measured load times.
- A complete TCC document: requirements, DFD, DER, data dictionary, schedule, UI specification and a user manual.

## The project

- **Grupo SoftWar:** Andressa Camila Campos Soares, Bruna Cristina Berges, Bruno Cezar Schio, Guilherme Marques de Queiroz, Lelis Alves da Silva, and me (Rodrigo Vieira da Silva).
- **Advisors:** Neucy D. Xavier Pinto and Neusa Camargo · **Course coordination:** Renata Alves L. Brosco.
- **Client:** Master DVD, a family video rental store in Tapiraí-SP.
- **Preserved and sanitized:** the original SVN commits were rescued from Assembla and rewritten to remove database credentials and build artifacts; the repository now has a README, mise tasks, Gitleaks and CI.

## Related Post

- [XDEvolution: My Technical School TCC - a Video Rental System in C#/.NET (2010)](posts-xdevolution-technical-school-tcc.html)
- [My resume](resume.html)
