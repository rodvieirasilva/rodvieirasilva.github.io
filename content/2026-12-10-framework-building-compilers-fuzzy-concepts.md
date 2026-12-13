---
language: en
stream: posts
title: "Framework for Building Compilers with Fuzzy Concepts (Computer Engineering Thesis)"
slug: framework-building-compilers-fuzzy-concepts
date: 2026-12-10
extra:
  image: static/posts/covers/posts-framework-building-compilers-fuzzy-concepts.png
tags: compilers, fuzzy-logic, csharp, automata, facens, ai
description: Summary of my B.S. in Computer Engineering thesis at FACENS (2015) — combining Fuzzy Finite Automata, Fuzzy Regex, modified LR(1) and CYK parsers in a C# framework that tolerates and recovers from lexical and syntactic errors.
---

For my undergraduate capstone thesis (*TCC*) in **Computer Engineering** at **[FACENS](https://facens.br/)** (2015, advised by Prof. Marcos Maurício Lombardi Pellini Fernandes, **final score 10/10**), I built an open-source C# framework — **[Compiler-With-Fuzzy](projects-compiler-with-fuzzy.html)** — to explore an under-studied intersection of computer science:

> **What happens when you replace binary pass/fail compiler stages with Fuzzy Logic degrees of membership (`[0, 1]`)?**

Traditional compilers are strictly discrete: a token either matches a regular expression or fails; a sentence either belongs to a context-free grammar or raises a syntax error. By bringing **Fuzzy Logic** (inspired by Lotfi A. Zadeh) into lexical and syntactic analysis, a compiler can **measure how close an input is to valid syntax, recover from typos and reordered tokens, and still produce a corrected parse tree**.

## Architecture of the C# Framework

The framework ([github.com/rodvieirasilva/Compiler-With-Fuzzy](https://github.com/rodvieirasilva/Compiler-With-Fuzzy)) is organized into five modular layers driven by a declarative XML configuration (`CompilerXmlParser` + `CompilerFuzzy`):

### 1. Fuzzy Finite Automata (FFA) & Fuzzy Regex (`FREGEX`)
- Extends classic finite automata so character transitions carry membership degrees in `[0, 1]`, modeling approximate string matching (insertions, deletions, substitutions).
- Exposes configurable **t-norm** and **t-conorm** operators (such as `MULTIPLY` and `MAX`) via `RecognitionFuzzy` to combine membership scores along automaton paths.

### 2. Two Lexical Analysis Strategies
- **`FullLexicalAnalysis`:** Evaluates fuzzy regexes across every substring of the input — thorough, but generates dense transition graphs.
- **`TokenizerLexicalAnalysis`:** Splits input by whitespace first and keeps the highest-membership token candidates per slice, dramatically reducing the number of states and arcs while still tolerating typos.

### 3. Two Fuzzy / Probabilistic Syntactic Parsers
Inheriting from `SyntacticAnalysisAbstract`, the framework implements two classic parsing algorithms adapted to propagate membership scores:
- **`SyntacticAnalysisLR1` (Modified LR(1)):** Propagates rule membership (`pertinence`) across grammar reductions and uses `FixSyn` + `NodeToTreeContainer` to rewrite matched imperfect rules back to their canonical parent rule (`idRuleParent`).
- **`SyntacticAnalysisCYK` (CYK for PCFGs):** Supports Probabilistic Context-Free Grammars in Chomsky Normal Form (CNF). While results were comparable to the modified LR(1) parser, requiring end users to write grammars strictly in CNF proved much harder in practice.

### 4. Declarative XML Grammar Configuration
Instead of hardcoding lexers and parsers, users define norms, tokens (`fregex`), terminals/non-terminals, and weighted rules in XML:

```xml
<Rule id="1" typeName="Main" sourceName="Initial" pertinence="1" default="true">
  <Description><![CDATA[Initial=>dog get ball]]></Description>
</Rule>
<Rule id="3" typeName="Main" sourceName="Initial" pertinence="0.9" idRuleParent="1" default="false">
  <Description><![CDATA[Initial=>get dog ball]]></Description>
</Rule>
```

## Example: Recovering from Both Lexical & Syntactic Errors

When fed the malformed sentence `"geet dog ball"`, the framework:
1. **Lexical stage:** Matches `"geet"` to token `get` with membership **`0.8`** (one character deletion cost).
2. **Syntactic stage:** Matches `"get dog ball"` to Rule #3 (`pertinence="0.9"`) and maps it back to the canonical parent Rule #1 (`"dog get ball"`).
3. **Combined score:** Applies the configured t-norm (`0.8 × 0.9 = 0.72`) and outputs both the corrected sentence and its parse tree.

Even heavily degraded inputs like `"ogo geet balll"` are still parsed and scored (`0.3072` combined membership) instead of aborting on the first invalid character.

## Proof of Concept: Forgiving SQL Query Tool

To validate every layer end-to-end, I built a desktop database query application designed for non-technical users. Using a fuzzy Portuguese query grammar, the compiler translated:

- **Input (with typo + inverted condition):** `"Clientee sendo 1 maior que Codigo"`
- **Corrected & Compiled SQL:** `SELECT * FROM CLIENTE WHERE id > 1`

The lexical layer fixed `"Clientee"` → `"Cliente"`, while the fuzzy syntactic layer recognized the inverted comparison `"1 maior que Codigo"` → `"codigo maior que 1"` and highlighted the suggested correction before executing the query.

## The Solution, Project by Project

The GitHub repository is a Visual Studio solution from 2015, and its project list is almost a table of contents for the thesis:

- `CompilerWithFuzzy.Core` - the shared abstractions every other project builds on.
- `CompilerWithFuzzy.AutomaFuzzy` - the fuzzy finite automata and fuzzy regex engine.
- `CompilerWithFuzzy.GrammarFuzzy` - the grammar model and the declarative XML grammar parsing.
- `CompilerWithFuzzy.Compiler` - the lexical strategies and the LR(1) and CYK syntactic analyses.
- `CompilerWithFuzzy.Examples` - the sample grammars and the forgiving SQL query application.
- `CompilerWithFuzzy.Compiler.Tests` - the test project, because even a 2015 thesis deserves tests.
- `CompilerWithFuzzy.Logger` - logging, kept separate so the algorithms stay readable.

Around them: `grammarsV4/` with the XML grammars, `Documentos/` with the thesis, and `Librarys/`, `packages/` and `.nuget/` with vendored dependencies - plus a `clean.bat`, because of course there is a Windows batch file. In 2015, restoring NuGet packages was not always a given, so binary dependencies lived next to the code.

That structure is the thesis in miniature: separate the fuzzy theory (automata, grammar) from the compiler pipeline, keep the examples out of the engine, and make the whole thing configurable from XML instead of hardcoded.

## Reflections & Legacy

Looking back over a decade later, this thesis planted seeds that still shape how I engineer software today — from building custom parsers (like a Lucene/Irony parser at [TRF3](resume.html)) to designing fault-tolerant developer tools. Even the three epigraph quotes from this thesis (Proverbs 19:8, Shakespeare's *Romeo and Juliet*, and Lotfi A. Zadeh) still live on my [About](about.html) page.

## Related Pages

- Project showcase & source code: [Compiler With Fuzzy](projects-compiler-with-fuzzy.html)
- My graduate thesis at USP/Esalq (MBA in Project Management): [IT Project Procurement: Decision-Making in Startups Under Budget Constraints](posts-it-project-procurement-startups-budget-constraints.html)
- Full academic & professional timeline: [Resume](resume.html) · [About](about.html)
