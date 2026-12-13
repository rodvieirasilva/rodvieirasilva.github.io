---
title: Compiler With Fuzzy
slug: compiler-with-fuzzy-pt
date: 2016-07-22
language: pt
translates: projects-compiler-with-fuzzy
tags: csharp, compilers, fuzzy-logic, academic
description: Framework em C# para construção de compiladores incorporando conceitos de Lógica Fuzzy, ligado à publicação acadêmica homônima.
extra:
  archived: true
  since: "2015"
  language: C#
  repo_url: https://github.com/rodvieirasilva/Compiler-With-Fuzzy
  image: static/projects/compiler-with-fuzzy.png
  technologies: ["C#", ".NET", "Compilers", "Fuzzy Logic", "Automata", "SQLite"]
  featured: false
---

**Compiler-With-Fuzzy** é um framework em **C#** que explora a aplicação de conceitos de **Lógica Fuzzy** na construção de compiladores, desenvolvido junto à publicação acadêmica *Framework for building compilers with fuzzy concepts* na **FACENS**.

## O Que Ele Faz

- **Autômatos finitos fuzzy e regex fuzzy** - transições de caractere carregam um grau de pertinência em `[0, 1]` em vez de casamento binário, com operadores t-norma e t-conorma configuráveis.
- **Duas estratégias léxicas** - análise completa de substrings e uma baseada em tokenizer que mantém os melhores candidatos por fatia.
- **Dois analisadores sintáticos fuzzy** - um LR(1) modificado que propaga a pertinência das regras e um CYK para gramáticas livres de contexto probabilísticas.
- **Gramáticas declarativas em XML** - tokens, terminais, não-terminais e regras ponderadas definidos em XML.
- **Prova de conceito** - uma ferramenta de consulta SQL tolerante, que aceita um erro de digitação e uma comparação invertida e ainda compila para SQL válido.

## Por Dentro

Uma solution do Visual Studio com sete projetos C#: `Core`, `AutomaFuzzy`, `GrammarFuzzy`, `Compiler`, `Examples`, `Compiler.Tests` e `Logger` - além dos documentos da tese, das gramáticas XML em `grammarsV4` e dependências vendorizadas da época em que restaurar NuGet não era garantido.

## Artigo Relacionado

- [Framework para Construção de Compiladores com Conceitos Fuzzy (TCC de Engenharia da Computação)](posts-framework-construcao-compiladores-conceitos-fuzzy.html)
