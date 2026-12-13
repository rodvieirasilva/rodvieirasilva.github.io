---
language: en
stream: posts
title: "Authoring Programming Contest Problems: Silva Star and the Art of a Fair Statement"
slug: authoring-programming-contest-problems
date: 2026-12-13
extra:
  image: static/posts/covers/posts-authoring-programming-contest-problems.png
tags: algorithms, competitive-programming, python, problems, education
description: What goes into writing a contest problem - a clear story, bilingual statements, tight constraints, sample I/O and a reference solution - using Silva Star, my spaceship sorting problem, as the example.
---

Before I was writing software for a living, I was solving algorithm problems for fun - and in 2014 that paid off with first place at the regional SBC programming contest in Sorocaba. The other side of that world is far less documented: writing the problems. A good contest problem is a small piece of design, and I keep my authorial ones in [programming-contest-problems](https://github.com/rodvieirasilva/programming-contest-problems).

## Anatomy of a Problem

Every problem in the repository has the same structure, in English and Portuguese:

- `problem_en.md` and `problem_pt-br.md` - the statement, input/output format, constraints and samples
- `solution/en/problem.py` and `solution/pt-br/problem.py` - the reference solution
- `examples_en.in` / `examples_pt-br.in` - the sample input
- a template (`padrao.docx`, `padrao.in`, `padrao.out`, `padrao.cpp`) for the contest format

The bilingual part is not decoration. A contest problem read in a second language is a fairness issue: if the statement is ambiguous, the person solving it in Portuguese should be ambiguous in exactly the same way as the person reading English. Translating the statement is also the best review: every sentence you have to rewrite makes you notice a hidden assumption.

## Silva Star

The first problem in the repository is **Silva Star**, a spaceship analyzing rare samples from unknown planets. Each sample has four attributes: a name, a category (crystalline, gaseous, metallic, organic or synthetic), a chemical analysis score and an energy stability value.

The categories have a fixed priority, and within each category the ordering rules are different:

- **crystalline** - smallest chemical analysis first, then name
- **gaseous** - largest energy stability first, then name
- **metallic** - name alphabetically, then largest chemical analysis
- **organic** - name, then smallest energy stability
- **synthetic** - smallest energy stability, then largest chemical analysis

For each planet you print the three most relevant elements. With `N` and `M` up to `10^5`, the interesting part is not the sort itself - it is writing a comparator that is total, consistent and fast, and resisting the temptation to sort five times.

I like this problem because it is honest about what contests test: reading rules carefully, composing them without contradictions, and handling big input without `O(n²)` heroics. It is also the kind of statement where the example is the specification - which is why the samples matter so much.

## What Makes a Problem Fair

Writing a few of these taught me rules that apply outside contests too:

- **The constraints are part of the statement.** "Up to 10^5" tells the solver more about the expected complexity than any hint.
- **The sample must be the first test.** It should exercise the rules, not just the happy path - and it should be small enough to verify by hand.
- **Ambiguity is a bug.** If two correct readers can disagree about the output, the statement is wrong.
- **The reference solution is the proof.** If the solution is ugly, the problem is probably underspecified.
- **A story helps, but never at the cost of precision.** The spaceship is fun; the priority table is the problem.

## The Repository

Everything is plain Markdown and Python, with CI and a secrets scan in GitHub Actions. The problems are meant to be used: train for a contest, build a mock exam, or just read a statement and try to solve it before looking at the solution.

## What I Learned

- **Writing a problem is harder than solving one.** The author has to hold every interpretation in their head at once.
- **Bilingual statements make you a better writer in both languages.**
- **Constraints and samples are documentation**, and they deserve the same care as the prose.
- **The 2014 contest medal was fun; the problems I wrote are the part I can still share.**

The repository is on the [Programming Contest Problems project page](projects-programming-contest-problems.html).

## Related Pages

- Project: [Programming Contest Problems](projects-programming-contest-problems.html)
- [My resume](resume.html)
