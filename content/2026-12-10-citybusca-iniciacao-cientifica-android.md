---
language: pt
stream: posts
title: "CityBusca: um App Android de Transporte Público e um Servidor Java da Minha Iniciação Científica de 2011"
slug: citybusca-iniciacao-cientifica-android
date: 2026-12-10
translates: posts-citybusca-scientific-initiation-android
tags: android, java, facens, scientific-initiation, retro
description: Revisitando o CityBusca (originalmente SoroBus) - um app Android e um servidor SOAP em Java para os ônibus de Sorocaba, feitos numa iniciação científica na FACENS em 2011-2012 e agora republicados no GitHub com histórico saneado.
---

Em 2011, cursando Engenharia de Computação na FACENS, entrei num projeto de iniciação científica sobre transporte público em Sorocaba. O resultado foi o **SoroBus** - depois renomeado **CityBusca** -, um app Android para o passageiro com um servidor Java por trás. Quatorze anos depois, publiquei tudo de novo no GitHub: [rodvieirasilva/citybusca](https://github.com/rodvieirasilva/citybusca).

![Splash do CityBusca no Android](/static/posts/citybusca/splash.gif)

*A splash original do Android, ainda animada depois de todos esses anos.*

## O problema difícil eram os dados

O sistema de ônibus tinha centenas de linhas, e a informação morava no site da operadora: tabelas HTML, uma página por linha, sem API, sem JSON, nada que um celular conseguisse consumir. Por isso o projeto tinha duas metades. A primeira era um importador desktop que rasgava as páginas da operadora e as transformava num banco local. A segunda era o app Android que lia esse banco e mostrava ao passageiro o que ele precisava: qual linha, que horas, por onde passa, onde integra e quando descer.

O importador (`ImportacaoGenerica`) é uma aplicação Java Swing que lê tabelas CSV exportadas dos dados da operadora e também busca as páginas de horário direto com `URL.openStream()`. Para tirar os campos do HTML, ele usa um ajudante chamado `mStringEntreStringRF` - "string entre marcadores" -, porque era o que a gente tinha em 2011. Ele lê o nome da empresa entre `cia: ` e `</p>`, a descrição da linha entre `</b></span><b> - ` e `|`, e assim por diante, gravando tudo em `DBBUS.xml`.

Até hoje isso me faz rir: XML como banco de dados, um esquema que eu mesmo desenhei e um caminho do Windows cravado no código do importador (`D:\Projetos\CityBUSca\Doc\TabelasUrbes\...`). Não era elegante, mas funcionava - e me ensinou a coisa que ainda importa: quando não existe API, você lê a página.

## O app

O `CityBUSca` é um app Android da era Eclipse ADT, e a interface é um conjunto de abas que qualquer pessoa que usou Android em 2012 reconhece:

- **Principal** - busca de linha com autocomplete e favoritos reordenáveis arrastando.
- **Abas de dia** - horários de dia útil, sábado e domingo, porque a escala muda completamente conforme o dia.
- **Detalhe da linha** - itinerário, terminais e a lista de integrações.
- **Integração** - o recurso de que ainda gosto mais: para uma linha escolhida, ele encontra toda transferência em que ela é origem ou destino e mostra o que conecta com o quê, na ida e na volta.
- **Locais** - bicicletários e estacionamentos de bike, com a visão de mapa.

Por baixo existe uma camada de dados escrita à mão sobre o XML, com modelos para cidades, terminais, empresas, linhas, ruas, pontos, feriados, dias, horários, integrações, favoritos, legendas e bicicletas - dezoito classes. E alguns widgets reutilizáveis que viviam como projetos Eclipse separados: uma lista com arrastar-e-soltar, um diálogo de arquivo, uma gaveta deslizante e o importador genérico.

O despertador merece um parágrafo honesto. Ele não calcula a hora de acordar. O `AlarmeControle` abre o app de relógio do próprio celular, tentando um a um os pacotes conhecidos de HTC, Android padrão, Motorola, Sony Ericsson e Samsung até achar um que exista. Em 2012 esse era o jeito pragmático de conseguir um alarme confiável numa plataforma fragmentada - a mesma fragmentação que faz "é só usar a API do sistema" soar engraçado hoje.

O mapa é um `MapActivity` com a chave do Google Maps v1 colada no XML do layout. Ele mostra um mapa. A lógica interessante nunca esteve ali.

## O servidor era a metade acadêmica

O `CityBuscaServer` é uma aplicação web Java: páginas JSP e um serviço SOAP com Axis2. Os modelos estão lá - `Ponto`, `Bicicleta`, `Bicicletario` - e também um `HelloWS` que devolve um nome.

E aqui vai a parte honesta: o serviço SOAP era quase um esqueleto. O `WSCityBusca.getPontosProximos` devolve cinco pontos fixos chamados "Hospital", e passa `longitude` duas vezes - uma delas no lugar da latitude. Os dados reais sempre vieram do XML; o servidor era a parte que o projeto acadêmico esperava que a gente demonstrasse. Deixei exatamente como estava, porque era isso que o projeto era. O app na mão e o serviço no navegador estavam em níveis de acabamento bem diferentes.

## A stack de 2011

Eclipse ADT, o SDK do Android da época, Ant no lugar do Gradle, ksoap2 para SOAP, Axis2 no Tomcat, Google Maps para Android v1 e arquivos XML como banco de dados. O app Android ia junto com uma pasta `libs/` cheia de jars e nenhum gerenciador de dependências - exatamente a cara da época.

As mensagens de commit são uma cápsula do tempo. Uma delas diz "Se alguém estiver ouvindo isso. Adicionei os projetos principais e os diagramas.", escrita de madrugada em janeiro de 2012. Outra é só "Se exister alguem aih." Eu estava, aparentemente, programando sozinho e falando com o vazio. Ler isso hoje é engraçado e um pouco tocante - o projeto era real o bastante para me manter acordado, mas não havia ninguém do outro lado do log.

## Publicando em 2026

O código morava num repositório SVN no Assembla. Mantive os **128 commits originais** e reescrevi o histórico para remover as chaves da API do Google Maps embutidas (hoje placeholders `YOUR_API_KEY`) e os artefatos compilados (`.class`, `bin/`, `gen/`). O repositório agora tem README, tarefas do mise, varredura Gitleaks e workflow de CI.

O GIF da splash vem dos próprios recursos `drawable` do repositório - o app em si precisa de um SDK do Android de 2012 para rodar, uma peça de museu que eu não quis ressuscitar.

## Por que isso importa

Foi meu primeiro projeto Android (embora não o primeiro cliente-servidor) e o primeiro com dados que não eram exercício de escola. A maior parte do código está datada hoje - mas as perguntas eram as mesmas que eu ainda enfrento: onde os dados moram, como app e servidor conversam e como encaixar um mapa, um banco e uma tabela de ônibus num celular de 2011.

A resposta, como sempre, era: dá um jeito, cacheia bastante e entrega.

## Páginas Relacionadas

- Projeto: [CityBusca](projects-citybusca-pt.html)
- Outro resgate da memória: [XDEvolution, meu TCC do técnico](posts-xdevolution-tcc-tecnico.html)
- [Meu currículo](resume-pt.html)
