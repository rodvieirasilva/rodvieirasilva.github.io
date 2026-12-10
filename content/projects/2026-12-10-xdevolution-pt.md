---
language: pt
title: XDEvolution
slug: xdevolution-pt
date: 2026-11-26
translates: projects-xdevolution
tags: csharp, dotnet, winforms, sqlserver, tcc
description: Sistema de controle de vídeo locadora em C#/.NET 3.5 e SQL Server - meu TCC do curso técnico na ETEC Fernando Prestes (nota 10/10), feito pelo grupo SoftWar e agora publicado no GitHub com histórico saneado.
extra:
  language: C#
  repo_url: https://github.com/rodvieirasilva/xdevolution
  image: static/projects/xdevolution.png
  technologies: ["C#", ".NET Framework 3.5", "WinForms", "WPF", "SQL Server"]
  featured: false
---

**XDEvolution** é uma aplicação desktop para administrar uma vídeo locadora: cadastro de filmes, clientes e usuários, locações, devoluções, prazos e relatórios, com persistência em SQL Server. Foi meu **TCC do Curso Técnico em Informática na ETEC Fernando Prestes** (Sorocaba), apresentado em 29/11/2010 e avaliado com **nota 10/10**.

## O Projeto

- **Grupo SoftWar:** Andressa Camila Campos Soares, Bruna Cristina Berges, Bruno Cezar Schio, Guilherme Marques de Queiroz, Lelis Alves da Silva e eu (Rodrigo Vieira da Silva).
- **Orientadores:** Neucy D. Xavier Pinto e Neusa Camargo.
- **Stack:** C# no .NET Framework 3.5, aplicação WinForms com um componente WPF de fluxo/thumbnails, persistência em SQL Server com DataSets tipados e instalador próprio do banco.

## Destaques

- **Fluxo completo de locação:** filmes, clientes, locações, devoluções, multas por atraso e relatórios.
- **Captura de encoding das páginas:** um utilitário `EncodingTools` de mais de 500 linhas construído sobre a API COM `IMultiLanguage` do Windows para detectar o code page de páginas baixadas, converter para UTF-8 e decodificar entidades HTML - um problema genuinamente difícil em 2010, que reutilizei em outros trabalhos depois.
- **Uma rotina de testes registrada:** fluxos de CRUD, casos de exclusão com chave estrangeira, checagens de permissão e testes de capacidade (10.000 filmes com imagens), com os tempos de carga medidos.
- **Artefatos de engenharia de verdade:** requisitos, DFD, DER, dicionário de dados e cronograma no documento do TCC, especificados com um cliente real (Master DVD).
- **Captura por webcam em 2010:** fotos de clientes, dependentes e usuários - e capas de filmes - tiradas direto da câmera nos formulários de cadastro, com a opção de escolher um arquivo.
- **Histórico preservado e saneado:** os commits originais do SVN foram resgatados do Assembla e reescritos para remover credenciais de banco e artefatos de build antes da publicação.

## Artigo Relacionado

- [XDEvolution: Meu TCC do Técnico - um Sistema de Vídeo Locadora em C#/.NET (2010)](posts-xdevolution-tcc-tecnico.html)
