---
language: pt
stream: posts
title: "Escrevendo Problemas de Maratona: Silva Star e a Arte de um Enunciado Justo"
slug: criando-problemas-de-maratona
date: 2026-12-13
translates: posts-authoring-programming-contest-problems
extra:
  image: static/posts/covers/posts-criando-problemas-de-maratona.png
tags: algorithms, competitive-programming, python, problems, education
description: O que existe por trás de um problema de maratona - uma história clara, enunciados bilíngues, restrições bem pensadas, exemplos de E/S e uma solução de referência - usando o Silva Star, meu problema de ordenação espacial, como exemplo.
---

Antes de escrever software para viver, eu resolvia problemas de algoritmo por diversão - e em 2014 isso rendeu o primeiro lugar na maratona regional da SBC em Sorocaba. O outro lado desse mundo é muito menos documentado: escrever os problemas. Um bom problema de maratona é uma peça pequena de design, e eu guardo os meus em [programming-contest-problems](https://github.com/rodvieirasilva/programming-contest-problems).

## A Anatomia de um Problema

Cada problema no repositório tem a mesma estrutura, em inglês e português:

- `problem_en.md` e `problem_pt-br.md` - o enunciado, formato de entrada/saída, restrições e exemplos
- `solution/en/problem.py` e `solution/pt-br/problem.py` - a solução de referência
- `examples_en.in` / `examples_pt-br.in` - a entrada de exemplo
- um template (`padrao.docx`, `padrao.in`, `padrao.out`, `padrao.cpp`) para o formato da competição

A parte bilíngue não é enfeite. Um problema lido em segunda língua é uma questão de justiça: se o enunciado é ambíguo, quem resolve em português deveria encontrar exatamente a mesma ambiguidade de quem lê em inglês. Traduzir o enunciado também é a melhor revisão: cada frase que você precisa reescrever revela uma suposição escondida.

## Silva Star

O primeiro problema do repositório é o **Silva Star**, uma nave analisando amostras raras de planetas desconhecidos. Cada amostra tem quatro atributos: nome, categoria (cristalino, gasoso, metálico, orgânico ou sintético), nota de análise química e estabilidade energética.

As categorias têm prioridade fixa e, dentro de cada uma, as regras de ordenação são diferentes:

- **cristalino** - menor análise química primeiro, depois nome
- **gasoso** - maior estabilidade energética primeiro, depois nome
- **metálico** - nome em ordem alfabética, depois maior análise química
- **orgânico** - nome, depois menor estabilidade energética
- **sintético** - menor estabilidade energética, depois maior análise química

Para cada planeta você imprime os três elementos mais relevantes. Com `N` e `M` até `10^5`, o interessante não é a ordenação em si - é escrever um comparador total, consistente e rápido, resistindo à tentação de ordenar cinco vezes.

Gosto desse problema porque ele é honesto sobre o que uma maratona testa: ler regras com atenção, compô-las sem contradições e aguentar entrada grande sem heroísmo `O(n²)`. É também o tipo de enunciado em que o exemplo é a especificação - por isso os exemplos importam tanto.

## O Que Torna um Problema Justo

Escrever alguns destes me ensinou regras que valem fora da maratona:

- **As restrições são parte do enunciado.** "Até 10^5" diz mais sobre a complexidade esperada do que qualquer dica.
- **O exemplo deve ser o primeiro teste.** Ele precisa exercitar as regras, não só o caminho feliz - e ser pequeno o bastante para verificar à mão.
- **Ambiguidade é bug.** Se dois leitores corretos podem discordar sobre a saída, o enunciado está errado.
- **A solução de referência é a prova.** Se a solução é feia, provavelmente o problema está mal especificado.
- **História ajuda, mas nunca à custa da precisão.** A nave é divertida; a tabela de prioridades é o problema.

## O Repositório

Tudo é Markdown puro e Python, com CI e varredura de segredos no GitHub Actions. Os problemas existem para serem usados: treinar para uma maratona, montar um simulado ou só ler um enunciado e tentar resolver antes de olhar a solução.

## O Que Eu Aprendi

- **Escrever um problema é mais difícil do que resolver.**
- **Enunciado bilíngue te faz um escritor melhor nas duas línguas.**
- **Restrições e exemplos são documentação** e merecem o mesmo cuidado que o texto.
- **A medalha de 2014 foi divertida; os problemas que escrevi são a parte que ainda posso compartilhar.**

O repositório está na [página do Programming Contest Problems](projects-programming-contest-problems-pt.html).

## Páginas Relacionadas

- Projeto: [Programming Contest Problems](projects-programming-contest-problems-pt.html)
- [Meu currículo](resume-pt.html)
