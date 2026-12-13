---
language: en
title: Compiler With Fuzzy
slug: compiler-with-fuzzy
date: 2016-07-22
tags: csharp, compilers, fuzzy-logic, academic
description: Framework for compiler construction incorporating Fuzzy Logic concepts, accompanying the publication 'Framework for building compilers with fuzzy concepts'.
extra:
  archived: true
  since: "2015"
  language: C#
  repo_url: https://github.com/rodvieirasilva/Compiler-With-Fuzzy
  image: static/projects/compiler-with-fuzzy.png
  technologies: ["C#", ".NET", "Compilers", "Fuzzy Logic", "Automata", "SQLite"]
  featured: false
---

**Compiler-With-Fuzzy** is a **C#** framework exploring the integration of **Fuzzy Logic** concepts into compiler construction, developed alongside my academic publication *Framework for building compilers with fuzzy concepts* at **FACENS**.

## What It Does

- **Fuzzy finite automata and fuzzy regex** - character transitions carry a membership degree in `[0, 1]` instead of a binary match, with configurable t-norm and t-conorm operators.
- **Two lexical strategies** - a full substring analysis and a tokenizer-based one that keeps the best candidates per slice.
- **Two fuzzy syntactic parsers** - a modified LR(1) that propagates rule pertinence, and a CYK parser for probabilistic context-free grammars.
- **Declarative XML grammars** - tokens, terminals, non-terminals and weighted rules defined in XML.
- **A proof-of-concept** - a forgiving SQL query tool that accepts a typo and an inverted comparison and still compiles to valid SQL.

## Under the Hood

A Visual Studio solution with seven C# projects: `Core`, `AutomaFuzzy`, `GrammarFuzzy`, `Compiler`, `Examples`, `Compiler.Tests` and `Logger` - plus the thesis documents, the `grammarsV4` XML grammars and vendored dependencies from the era before NuGet restore was reliable.

## Related Post

- [Framework for Building Compilers with Fuzzy Concepts (Computer Engineering Thesis)](posts-framework-building-compilers-fuzzy-concepts.html)
