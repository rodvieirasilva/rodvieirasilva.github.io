---
language: pt
title: CityBusca
slug: citybusca-pt
date: 2026-11-25
translates: projects-citybusca
tags: android, java, jsp, axis2, facens
description: App de transporte público de Sorocaba - cliente Android e servidor Java JSP/Axis2 SOAP - feito em 2011-2012 como iniciação científica na FACENS (originalmente SoroBus), agora publicado com histórico saneado.
extra:
  language: Java
  repo_url: https://github.com/rodvieirasilva/citybusca
  image: static/projects/citybusca.png
  technologies: ["Java", "Android", "JSP", "Axis2", "Google Maps", "XML"]
  featured: false
---

**CityBusca** (originalmente **SoroBus**) é um app de transporte público de Sorocaba: um app Android para o passageiro e um servidor Java que entrega os dados dos ônibus. Fiz o projeto em 2011-2012 como **iniciação científica na FACENS**.

## O Que Ele Faz

- **App Android (`CityBUSca`):** linhas, horários, itinerários, integração entre linhas, mapa, despertador para descer no ponto certo e informação de bicicletários.
- **Servidor Java (`CityBuscaServer`):** páginas JSP e um web service SOAP com Axis2 expondo os modelos de transporte (pontos, bicicletas, bicicletários).
- **Dados em XML:** `DBBUS.xml` (cidades, terminais, empresas, horários) e `BUSConf.xml` (configuração das cidades).

## Destaques

- Feito na era do Eclipse ADT, com servidor SOAP, cliente Android e integração com o Google Maps.
- Oito projetos Eclipse: o app, o servidor e widgets reutilizáveis (lista drag-and-drop, diálogo de arquivos, drawer deslizante, importador genérico).
- A republicação manteve os 128 commits originais do SVN, mas trocou as chaves da API do Google Maps por placeholders e removeu artefatos compilados do histórico.

## Artigo Relacionado

- [CityBusca: um App Android de Transporte e um Servidor Java da Minha Iniciação Científica de 2011](posts-citybusca-iniciacao-cientifica-android.html)
