---
language: pt
title: CityBusca
slug: citybusca-pt
date: 2026-11-25
translates: projects-citybusca
tags: android, java, jsp, axis2, facens
description: App de transporte público de Sorocaba - cliente Android e servidor Java JSP/Axis2 SOAP - feito em 2011-2012 como iniciação científica na FACENS (originalmente SoroBus), agora publicado com histórico saneado.
extra:
  archived: true
  since: "2011"
  language: Java
  repo_url: https://github.com/rodvieirasilva/citybusca
  image: static/projects/citybusca.png
  technologies: ["Java", "Android", "JSP", "Axis2", "Google Maps", "XML"]
  featured: false
---

**CityBusca** (originalmente **SoroBus**) é um app de transporte público de Sorocaba: um app Android para o passageiro e um servidor Java que entrega os dados dos ônibus. Fiz o projeto em 2011-2012 como **iniciação científica na FACENS**.

## O Que Ele Faz

- **App Android (`CityBUSca`):** busca de linha com autocomplete, horários de dia útil, sábado e domingo, itinerários, integração entre linhas, mapa, despertador e informação de bicicletários - além de favoritos reordenáveis.
- **Servidor Java (`CityBuscaServer`):** páginas JSP e um web service SOAP com Axis2 expondo os modelos de transporte (pontos, bicicletas, bicicletários).
- **Camada de dados em XML:** `DBBUS.xml` (cidades, terminais, empresas, horários) e `BUSConf.xml` (configuração das cidades), alimentados por um importador desktop que raspava as páginas HTML de horários da operadora.

## Por Dentro

- Era do Eclipse ADT: Ant no lugar do Gradle, ksoap2 para SOAP, Axis2 no Tomcat, Google Maps v1 e arquivos XML como banco de dados.
- Projetos Eclipse reutilizáveis: lista com arrastar-e-soltar, diálogo de arquivos, gaveta deslizante e o importador genérico.
- A republicação manteve os **128 commits originais do SVN**, trocou as chaves da API do Google Maps embutidas por placeholders `YOUR_API_KEY`, removeu artefatos compilados do histórico e adicionou README, tarefas do mise, Gitleaks e CI.

## Artigo Relacionado

- [CityBusca: um App Android de Transporte Público e um Servidor Java da Minha Iniciação Científica de 2011](posts-citybusca-iniciacao-cientifica-android.html)
- [Meu currículo](resume-pt.html)
