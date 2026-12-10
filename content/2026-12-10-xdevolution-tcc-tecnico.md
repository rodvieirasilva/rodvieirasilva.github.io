---
language: pt
stream: posts
title: "XDEvolution: Meu TCC do Técnico - um Sistema de Vídeo Locadora em C#/.NET (2010)"
slug: xdevolution-tcc-tecnico
date: 2026-12-10
translates: posts-xdevolution-technical-school-tcc
tags: csharp, dotnet, winforms, sqlserver, tcc
description: A história por trás do XDEvolution, meu TCC de 2010 na ETEC Fernando Prestes - um sistema de controle de vídeo locadora em C#/.NET 3.5 e SQL Server, feito pelo grupo SoftWar e avaliado com 10/10 -, agora publicado no GitHub.
---

Em novembro de 2010 apresentei meu TCC do Curso Técnico em Informática na **ETEC Fernando Prestes**, em Sorocaba, e tirei **10/10**. Dezesseis anos depois o código-fonte está público no GitHub - [rodvieirasilva/xdevolution](https://github.com/rodvieirasilva/xdevolution) - e este post conta a história por trás dele.

## O Projeto

O XDEvolution (*Sistema de Controle de Vídeo Locadora*) é uma aplicação desktop para administrar uma vídeo locadora: cadastro de filmes, clientes e usuários, locações, devoluções, prazos e relatórios, com persistência em SQL Server. Foi feito pelo **Grupo SoftWar** - Andressa Camila Campos Soares, Bruna Cristina Berges, Bruno Cezar Schio, Guilherme Marques de Queiroz, Lelis Alves da Silva e eu -, orientado por Neucy D. Xavier Pinto e Neusa Camargo, e apresentado em 29/11/2010. Nós seis continuamos amigos: mantemos contato, mesmo que distantes e com menos frequência do que gostaríamos. Todos os integrantes concordaram com a publicação do projeto e do código.

## A Stack de 2010

- **C# no .NET Framework 3.5**, com aplicação principal em WinForms e um componente WPF de fluxo/thumbnails (`FlowComponent`).
- **SQL Server**, com DataSets tipados e um instalador de banco separado (`InstaladorSQLSERVER`).
- Uma solution do Visual Studio com vários projetos, script manual do banco e o documento do TCC inteiro escrito no Word.

É exatamente a cara de um projeto desktop de 2010: sem gerenciador de pacotes, binários versionados no repositório e string de conexão do banco em arquivo de configuração. A splash screen até deslizava o logo para o lugar com uma animação controlada por timer - um detalhe pequeno de que a gente se orgulhava na época.

## As Telas

![Tela de splash do XDEvolution sobre fundo escuro](/static/posts/xdevolution/cover.png)

![Menu principal do sistema de vídeo locadora](/static/posts/xdevolution/menu.jpg)

*Menu principal - o centro do sistema de locação.*

![Tela de splash deslizando pela área de trabalho](/static/posts/xdevolution/splash.gif)

*A animação da splash, reconstruída a partir da imagem original e do passo de 12 px por tick do código - o app WinForms de 2010 não roda aqui, então isto não é uma gravação de tela.*

![Tela de cadastro de filmes com captura automática de dados](/static/posts/xdevolution/filmes.jpg)

*Cadastro de filmes: o formulário que se preenchia sozinho a partir da página do filme.*

![Tela de cadastro de clientes](/static/posts/xdevolution/clientes.jpg)

*Cadastro de clientes - com captura por webcam para a foto.*

*Todas as capturas extraídas do documento original do TCC.*

## A Parte Mais Difícil: Capturar o Encoding das Páginas

A peça de que ainda tenho mais orgulho é o `EncodingTools.cs`, um utilitário de mais de 500 linhas que detecta o encoding de uma página antes de lê-la. Ele usa a **API COM `IMultiLanguage`** do Windows para pontuar os code pages candidatos de um array de bytes, monta listas de preferência para streams (ciente de BOM) e para conteúdo MIME, e cai no padrão do sistema quando a detecção falha. Em cima disso, a aplicação baixa uma página web, detecta o code page dela, converte os bytes para UTF-8 e só então decodifica as entidades HTML (`&#xE1;`, `&#225;` e companhia) antes de extrair os dados de que precisava.

Em 2010 isso era genuinamente complicado: as páginas brasileiras misturavam ISO-8859-1, Windows-1252, UTF-8 e entidades HTML, e errar o `ç`, o `ã` ou o `é` quebrava a importação inteira. Essa rotina acabou sendo uma das peças mais reaproveitáveis que já escrevi - usei de novo em outros trabalhos.

Ela também alimentava um recurso que hoje parece óbvio: o formulário de cadastro de filme se preenchia sozinho. Você apontava para a página de um filme, ele baixava o HTML, capturava o encoding e raspava (scraping) o título original, direção, duração, ano, estúdio e sinopse direto para os campos. Em 2010, APIs e bases públicas de filmes eram mal uma ideia - o IMDb não tinha API pública, e a maioria dos catálogos brasileiros era página web comum, sem estrutura nenhuma.

## O Que Ainda Impressiona

Olhando com os olhos de 2026, algumas escolhas eram melhores do que um trabalho escolar de 2010 tinha o direito de ser:

- **Uma rotina de testes registrada:** o `Rotina Testes.txt` lista cada fluxo de CRUD, cada caso de exclusão com chave estrangeira, checagens de permissão e até testes de capacidade - 10.000 filmes com imagens, 5.000 filmes com 1.000 imagens - com os tempos de carga medidos (e as falhas anotadas com honestidade).
- **Documentação de engenharia completa:** o documento do TCC traz requisitos funcionais e não funcionais, DFD, DER, dicionário de dados por entidade, cronograma e especificação de telas.
- **Um cliente de verdade:** o sistema foi especificado junto com o dono da Master DVD, uma vídeo locadora familiar, depois de entrevistas e observação do processo manual que ele substituiu.
- **A stack de 2010, bem usada:** Extreme Programming como processo, DataSets tipados, um componente WPF para thumbnails, Crystal Reports para a notinha de locação e rankings, captura por webcam para fotos de clientes e capas de filmes, e um detector de encoding em nível de COM.

## Publicando em 2026

O código sobreviveu em um repositório SVN no Assembla, um dos projetos antigos que [resgatei para um arquivo local](posts-resgatando-projetos-antigos-assembla.html). Para publicar, mantive os quatro commits originais mas reescrevi o histórico com `git filter-branch`: credenciais de banco viraram placeholders `CHANGE_ME` e os artefatos compilados de `bin/` e `obj/` (que embutiam cópias dessas strings) saíram de todas as revisões. O repositório agora também tem README, tarefas do mise, varredura Gitleaks e workflow de CI.

TCC é um artefato estranho: ele captura você em um momento específico, com as ferramentas que você tinha. Olhando dezesseis anos depois, o código está datado do melhor jeito - e o 10/10 continua no README.

## Páginas Relacionadas

- Projeto: [XDEvolution](projects-xdevolution-pt.html)
- Meus outros TCCs: [FACENS - Framework para Construção de Compiladores com Conceitos Fuzzy](posts-framework-construcao-compiladores-conceitos-fuzzy.html) · [MBA USP/Esalq - Aquisição em Projetos de TI](posts-aquisicao-projetos-ti-startups-restricao-orcamentaria.html)
