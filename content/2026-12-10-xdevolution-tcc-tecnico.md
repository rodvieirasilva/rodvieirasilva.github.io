---
language: pt
stream: posts
title: "XDEvolution: Meu TCC do Técnico - um Sistema de Vídeo Locadora em C#/.NET (2010)"
slug: xdevolution-tcc-tecnico
date: 2026-12-10
extra:
  mermaid: true
translates: posts-xdevolution-technical-school-tcc
tags: csharp, dotnet, winforms, sqlserver, tcc
description: A história por trás do XDEvolution, meu TCC de 2010 na ETEC Fernando Prestes - um sistema de controle de vídeo locadora em C#/.NET 3.5 e SQL Server, feito pelo grupo SoftWar e avaliado com 10/10 -, agora publicado no GitHub, dezesseis anos depois.
---

Em novembro de 2010, nós seis ficamos de pé diante da banca na **ETEC Fernando Prestes**, em Sorocaba, para apresentar um sistema de vídeo locadora chamado XDEvolution. C#/.NET 3.5, WinForms, SQL Server e muita coragem. Tiramos **10/10**. Lembro mais da nota do que da apresentação em si. O que eu não esperava é que, dezesseis anos depois, estaria lendo aquele código de novo - e que a parte mais difícil de publicá-lo seria decidir o quanto de 2010 manter.

O código-fonte está público agora em [rodvieirasilva/xdevolution](https://github.com/rodvieirasilva/xdevolution). Esta é a história por trás dele.

## O cliente era de verdade

XDEvolution (*Sistema de Controle de Vídeo Locadora*) não foi exercício inventado. A gente especificou o sistema junto com o dono da **Master DVD**, uma vídeo locadora familiar em Tapiraí, interior de São Paulo, depois de entrevistas e horas observando o balcão. A loja rodava em planilhas de Excel, documentos de Word e notas de locação escritas à mão. Cliente atrasado? Era papel pra todo lado. Nossa missão era trocar isso por algo que um atendente que nunca tinha usado um computador conseguisse operar numa terça-feira à tarde.

Essa restrição moldou tudo: botões grandes, fluxos óbvios, cadastro que não pune quem digita devagar, relatórios para o fechamento do dia.

## Seis pessoas, uma stack

O grupo **SoftWar** era Andressa Camila Campos Soares, Bruna Cristina Berges, Bruno Cezar Schio, Guilherme Marques de Queiroz, Lelis Alves da Silva e eu. Fomos orientados por Neucy D. Xavier Pinto e Neusa Camargo, com a coordenação do curso de Renata Alves L. Brosco. Usamos Extreme Programming como processo, o que em 2010 significava iterações curtas, cronograma detalhado e muito papel.

A stack era bem 2010: aplicação principal em WinForms, componente WPF para as capas dos filmes (`FlowComponent`), DataSets tipados sobre SQL Server, instalador próprio do banco (`InstaladorSQLSERVER`), Crystal Reports para a notinha de locação e os rankings, e captura por webcam para fotos de clientes e capas de filmes. Sem gerenciador de pacotes, binários versionados no repositório, string de conexão no `app.config`. A splash deslizava o logo para o lugar com um timer - 12 pixels por tick - e a gente se orgulhava disso de verdade.

![Menu principal do sistema de vídeo locadora](/static/posts/xdevolution/menu.jpg)

*Menu principal - o centro do sistema de locação.*

## A parte mais difícil: adivinhar o encoding de uma página

A peça de que ainda tenho mais orgulho é o `EncodingTools.cs`, um utilitário de mais de 500 linhas que detecta o encoding de uma página antes de lê-la. Ele usa a **API COM `IMultiLanguage`** do Windows para pontuar os code pages candidatos de um array de bytes, monta listas de preferência para streams (ciente de BOM) e para conteúdo MIME, e cai no padrão do sistema quando a detecção falha. Em cima disso, a aplicação baixa uma página web, detecta o code page dela, converte os bytes para UTF-8, decodifica as entidades HTML (`&#xE1;`, `&#225;` e companhia) e só então extrai os dados de que precisa.

Em 2010 isso era genuinamente complicado. As páginas brasileiras misturavam ISO-8859-1, Windows-1252, UTF-8 e entidades HTML, e errar o `ç`, o `ã` ou o `é` quebrava a importação inteira. Reutilizei essa rotina em outros trabalhos; é uma das peças de código mais reaproveitáveis que já escrevi.

Ela também alimentava o recurso que eu demonstraria primeiro hoje: o cadastro de filme se preenchia sozinho. Você colava a URL de uma página de filme e o formulário recebia título original, direção, duração, ano, estúdio e sinopse. Em 2010 não havia API do IMDb e a maioria dos catálogos brasileiros era HTML sem estrutura nenhuma - então o detector de encoding era a diferença entre "funciona" e "funciona só em alguns sites".

![Tela de cadastro de filmes com captura automática de dados](/static/posts/xdevolution/filmes.jpg)

*Cadastro de filmes: o formulário que se preenchia sozinho a partir da página do filme.*

## Os testes que ninguém pediu

Trabalho de escola não precisa ter rotina de testes. O nosso tinha. O `Rotina Testes.txt` lista cada fluxo de CRUD, cada caso de exclusão com chave estrangeira, checagens de permissão e testes de capacidade - 10.000 filmes com imagens, 5.000 filmes com 1.000 imagens - com os tempos de carga medidos. As falhas também estão lá, com a honestidade de quem não fazia ideia de que uma nota poderia depender disso.

O documento do TCC conta a mesma história em prosa: requisitos funcionais e não funcionais, DFD, DER, dicionário de dados por entidade, cronograma, especificação de telas e manual do usuário. Ler isso hoje é encontrar uma versão mais jovem de mim mesmo que era bem mais organizada do que eu lembrava.

![Tela de cadastro de clientes](/static/posts/xdevolution/clientes.jpg)

*Cadastro de clientes - com captura por webcam para a foto.*

## O grupo que sobreviveu ao projeto

Aqui está a parte que não cabe num README do GitHub. Nos formamos e nos espalhamos: empregos, cidades, famílias. Mas nós seis nunca nos dissolvemos de verdade. Nosso grupo de conversa está ativo desde 2014 e guarda o arco inteiro - os primeiros anos comparando salários e caminhos de carreira, as piadas com os nomes dos métodos do código antigo, os planos de reencontro que sempre escorregavam.

```mermaid
flowchart TD
    A[2010 - TCC apresentado] --> B[2014 - grupo de conversa]
    B --> C[2015 - caça aos fontes]
    C --> D[2024 - reencontro]
    D --> E[2026 - repositório público]
```

Em 2015, um de nós foi atrás dos fontes do XDEvolution e perguntou no grupo se alguém ainda tinha uma cópia. A gente escavou o projeto velho junto, rindo das nossas próprias convenções de nome. Ninguém poderia prever que uma década depois ele estaria no GitHub com CI.

Tentamos nos encontrar por anos - cinema, jantar, "mês que vem". Em abril de 2024 finalmente conseguimos, em Sorocaba. Para alguns de nós, fazia quatorze anos desde o último abraço. A conversa retomou exatamente de onde parou, que é o único teste real de amizade. O grupo continua vivo até hoje.

Todos os seis integrantes concordaram com a publicação do projeto e do código.

## Publicando em 2026

O código sobreviveu num repositório SVN no Assembla - um dos projetos antigos que [resgatei para um arquivo local](posts-resgatando-projetos-antigos-assembla.html). Para publicar, mantive os quatro commits originais e reescrevi o histórico com `git filter-branch`: credenciais de banco viraram placeholders `CHANGE_ME`, e os artefatos compilados de `bin/` e `obj/` (que embutiam cópias dessas strings) saíram de todas as revisões. O repositório agora tem README, tarefas do mise, varredura Gitleaks e workflow de CI, além do documento do TCC convertido para Markdown.

Também regenerei as capturas de tela e o GIF da splash a partir do documento original do TCC, já que o app de 2010 não roda aqui - o GIF é uma reconstrução da animação, não uma gravação de tela.

![Tela de splash deslizando pela área de trabalho](/static/posts/xdevolution/splash-window.gif)

*A animação da splash, reconstruída a partir da imagem original e do passo de 12 px por tick do código.*

## O que eu aprendi

- **Restrição é recurso.** Um atendente que nunca usou computador é uma especificação melhor do que qualquer template de requisitos.
- **O difícil raramente é o recurso.** O cadastro automático parecia simples; embaixo havia 500 linhas de detecção de encoding.
- **Escreva os testes mesmo sem ninguém pedir.** Os números de capacidade no `Rotina Testes.txt` são o motivo de eu ainda confiar naquela camada de dados.
- **Código envelhece; gente não.** A stack está datada do melhor jeito. A amizade não está datada.

Dezesseis anos depois, o 10/10 continua no README. O resto está no grupo.

## Páginas Relacionadas

- Projeto: [XDEvolution](projects-xdevolution-pt.html)
- O resgate: [Resgatando projetos antigos do Assembla](posts-resgatando-projetos-antigos-assembla.html)
- Outro resgate da memória: [CityBusca, meu app Android de iniciação científica](posts-citybusca-iniciacao-cientifica-android.html)
- Meus outros TCCs: [FACENS - Framework para Construção de Compiladores com Conceitos Fuzzy](posts-framework-construcao-compiladores-conceitos-fuzzy.html) · [MBA USP/Esalq - Aquisição em Projetos de TI](posts-aquisicao-projetos-ti-startups-restricao-orcamentaria.html)
- [Meu currículo](resume-pt.html)
