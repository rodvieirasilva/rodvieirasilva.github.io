---
language: pt
stream: posts
title: "CityBusca: um App Android de Transporte e um Servidor Java da Minha Iniciação Científica de 2011"
slug: citybusca-iniciacao-cientifica-android
date: 2026-12-10
translates: posts-citybusca-scientific-initiation-android
tags: android, java, facens, scientific-initiation, retro
description: Revisitando o CityBusca (originalmente SoroBus) - um app Android e um servidor Java SOAP para os ônibus de Sorocaba, feito na iniciação científica na FACENS em 2011-2012 e agora republicado no GitHub com histórico saneado.
---

Em 2011, durante a graduação em Engenharia da Computação na FACENS, entrei em um projeto de iniciação científica sobre transporte público em Sorocaba. O resultado foi o **SoroBus** - depois renomeado **CityBusca** -, um app Android para o passageiro apoiado por um servidor Java com os dados dos ônibus. Quatorze anos depois, republiquei tudo no GitHub: [rodvieirasilva/citybusca](https://github.com/rodvieirasilva/citybusca).

![Tela de splash do CityBusca para Android](/static/posts/citybusca/splash.gif)

*A splash original do app Android, ainda animada depois de todos esses anos.*

## O Que Era

- **App Android:** activities para linhas, horários dia a dia, itinerário, integração entre linhas, mapa, despertador para descer no ponto certo e informação de bicicletários.
- **Servidor Java:** páginas JSP e um web service SOAP com Axis2, com modelos de pontos, bicicletas e bicicletários.
- **Camada de dados em XML:** `DBBUS.xml` com cidades, terminais, empresas e horários, e `BUSConf.xml` com a configuração de cada cidade.
- **Oito projetos Eclipse,** incluindo os widgets reutilizáveis que acompanhavam o app: lista drag-and-drop, diálogo de arquivos, drawer deslizante e importador genérico.

## A Stack de 2011

Eclipse ADT, o Android SDK da época, Axis2 para SOAP, JSP no Tomcat, Google Maps para Android (API v1, com a chave colada no XML do layout) e arquivos XML como banco de dados. Sem Gradle - Ant e Eclipse cuidavam do build.

## Publicando em 2026

O código vivia em um repositório SVN no Assembla. Mantive os **128 commits** e reescrevi o histórico para remover as chaves da API do Google Maps embutidas (agora placeholders `YOUR_API_KEY`) e os artefatos compilados (`.class`, `bin/`, `gen/`). O repositório agora tem README, tarefas do mise, varredura Gitleaks e workflow de CI.

## Por Que Importa

Foi meu primeiro projeto de app Android (mas não o primeiro cliente-servidor) e o primeiro com dados que não eram exercício de aula. A maior parte do código está datada hoje - mas as perguntas eram as mesmas que ainda enfrento: onde os dados moram, como o app e o servidor conversam, e como encaixar mapa, banco e tabela de ônibus em um celular de 2011.

## Páginas Relacionadas

- Projeto: [CityBusca](projects-citybusca-pt.html)
- Outro resgate da memória: [XDEvolution, meu TCC do técnico](posts-xdevolution-tcc-tecnico.html)
