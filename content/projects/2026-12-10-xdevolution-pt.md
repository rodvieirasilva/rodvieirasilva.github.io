---
language: pt
title: XDEvolution
slug: xdevolution-pt
date: 2026-11-26
translates: projects-xdevolution
tags: csharp, dotnet, winforms, sqlserver, tcc
description: Sistema de controle de vídeo locadora em C#/.NET 3.5 e SQL Server - meu TCC do curso técnico na ETEC Fernando Prestes (nota 10/10), feito pelo grupo SoftWar e agora publicado no GitHub com histórico saneado.
extra:
  archived: true
  since: "2010"
  language: C#
  repo_url: https://github.com/rodvieirasilva/xdevolution
  image: static/projects/xdevolution.png
  technologies: ["C#", ".NET Framework 3.5", "WinForms", "WPF", "SQL Server"]
  featured: false
---

**XDEvolution** é uma aplicação desktop para administrar uma vídeo locadora - cadastro de filmes, clientes e usuários, locações, devoluções, prazos, multas por atraso e relatórios - com persistência em SQL Server. Foi meu **TCC do Curso Técnico em Informática na ETEC Fernando Prestes** (Sorocaba), apresentado em 29/11/2010 e avaliado com **nota 10/10**. Dezesseis anos depois, o código-fonte, o documento do TCC e o histórico saneado estão públicos no GitHub.

## O que ele faz

- **Fluxo completo de locação:** cadastro de filmes, clientes, dependentes e usuários; locações, devoluções, prazos e multas por atraso; relatórios para o fechamento do dia.
- **Captura automática de dados de filmes:** cola a URL de uma página de filme e o formulário recebe título original, direção, duração, ano, estúdio e sinopse - alimentado por um detector de encoding próprio.
- **Captura por webcam:** fotos de clientes, dependentes e usuários, além de capas de filmes, direto da câmera nos formulários de cadastro, com a opção de escolher um arquivo.
- **Relatórios e rankings:** Crystal Reports para a notinha de locação e as listas de mais locados.
- **Administração e implantação:** níveis de permissão, instalador próprio do SQL Server e script de criação do banco.

## Por dentro

- C# no .NET Framework 3.5: aplicação principal em WinForms com um componente WPF de fluxo/thumbnails (`FlowComponent`).
- Persistência em SQL Server com DataSets tipados; strings de conexão substituídas por placeholders `CHANGE_ME` antes da publicação.
- `EncodingTools`: mais de 500 linhas construídas sobre a API COM `IMultiLanguage` do Windows - pontuação de code pages para arrays de bytes, preferências de stream cientes de BOM, preferências para conteúdo MIME, fallback para o padrão do sistema, conversão para UTF-8 e decodificação de entidades HTML.
- Extreme Programming como processo, com uma rotina de testes escrita cobrindo fluxos de CRUD, casos de exclusão com chave estrangeira, checagens de permissão e testes de capacidade (10.000 filmes com imagens) com tempos de carga medidos.
- Um documento de TCC completo: requisitos, DFD, DER, dicionário de dados, cronograma, especificação de telas e manual do usuário.

## O projeto

- **Grupo SoftWar:** Andressa Camila Campos Soares, Bruna Cristina Berges, Bruno Cezar Schio, Guilherme Marques de Queiroz, Lelis Alves da Silva e eu (Rodrigo Vieira da Silva).
- **Orientadores:** Neucy D. Xavier Pinto e Neusa Camargo · **Coordenação do curso:** Renata Alves L. Brosco.
- **Cliente:** Master DVD, vídeo locadora familiar em Tapiraí-SP.
- **Preservado e saneado:** os commits originais do SVN foram resgatados do Assembla e reescritos para remover credenciais de banco e artefatos de build; o repositório agora tem README, tarefas do mise, Gitleaks e CI.

## Artigo Relacionado

- [XDEvolution: Meu TCC do Técnico - um Sistema de Vídeo Locadora em C#/.NET (2010)](posts-xdevolution-tcc-tecnico.html)
- [Meu currículo](resume-pt.html)
