---
language: pt
stream: posts
title: "Framework para Construção de Compiladores com Conceitos Fuzzy (TCC de Engenharia da Computação)"
slug: framework-construcao-compiladores-conceitos-fuzzy
date: 2026-12-10
extra:
  image: static/posts/covers/posts-framework-construcao-compiladores-conceitos-fuzzy.png
translates: posts-framework-building-compilers-fuzzy-concepts
tags: compilers, fuzzy-logic, csharp, automata, facens, ai
description: Resumo do meu TCC de Engenharia da Computação na FACENS (2015) — unindo Autômatos Finitos Nebulosos, REGEX Fuzzy e analisadores LR(1) modificado e CYK em um framework C# capaz de tolerar e recuperar erros léxicos e sintáticos.
---

No meu Trabalho de Conclusão de Curso (TCC) em **Engenharia da Computação** pela **[FACENS](https://facens.br/)** (2015, orientado pelo Prof. Marcos Maurício Lombardi Pellini Fernandes, **nota final 10/10**), desenvolvi o framework open-source em C# **[Compiler-With-Fuzzy](projects-compiler-with-fuzzy-pt.html)** para investigar uma interseção pouco explorada na computação:

> **O que acontece quando trocamos as etapas binárias (aceita/rejeita) de um compilador por graus de pertinência da Lógica Fuzzy (`[0, 1]`)?**

Compiladores tradicionais são estritamente discretos: um token casa exatamente com uma expressão regular ou falha; uma sentença pertence à gramática livre de contexto ou interrompe a compilação com erro sintático. Ao trazer a **Lógica Nebulosa (Fuzzy)** (de Lotfi A. Zadeh) para a análise léxica e sintática, o compilador passa a **medir o quão próxima a entrada está da gramática válida, recuperar erros de digitação e inversões de ordem, e gerar uma árvore sintática corrigida**.

## Arquitetura do Framework em C#

O framework ([github.com/rodvieirasilva/Compiler-With-Fuzzy](https://github.com/rodvieirasilva/Compiler-With-Fuzzy)) foi estruturado em cinco camadas modulares configuradas por um XML declarativo (`CompilerXmlParser` + `CompilerFuzzy`):

### 1. Autômatos Finitos Nebulosos (AFN) e REGEX Fuzzy (`FREGEX`)
- Estende autômatos finitos clássicos atribuindo graus de pertinência em `[0, 1]` às transições, permitindo reconhecimento aproximado de cadeias (inserções, remoções e substituições de caracteres).
- Expõe operadores configuráveis de **t-norma** e **t-conorma** (como `MULTIPLY` e `MAX`) via `RecognitionFuzzy` para combinar as pertinências ao longo dos caminhos do autômato.

### 2. Dois Modos de Análise Léxica
- **`FullLexicalAnalysis`:** Tenta casar as expressões regulares fuzzy em todas as subcadeias da entrada — abrangente, mas gera grafos de transição densos.
- **`TokenizerLexicalAnalysis`:** Quebra a entrada por espaços antes de avaliar as expressões regulares fuzzy e preserva as maiores pertinências por trecho, reduzindo drasticamente a quantidade de estados e arcos sem perder a tolerância a erros de digitação.

### 3. Dois Analisadores Sintáticos (LR(1) Fuzzy e CYK Probabilístico)
Herdando de `SyntacticAnalysisAbstract`, o framework implementa dois algoritmos clássicos adaptados para propagar pertinências:
- **`SyntacticAnalysisLR1` (LR(1) Modificado):** Propaga a pertinência de cada regra gramatical nas reduções e usa `FixSyn` + `NodeToTreeContainer` para mapear regras aproximadas de volta para a regra canônica pai (`idRuleParent`).
- **`SyntacticAnalysisCYK` (CYK para GLCP):** Processa Gramáticas Livres de Contexto Probabilísticas na Forma Normal de Chomsky. Os resultados foram próximos aos do LR(1) modificado, mas exigir que o usuário defina a gramática em Forma Normal de Chomsky tornou a modelagem bem mais trabalhosa na prática.

### 4. Configuração Declarativa em XML
Em vez de programar analisadores manualmente, o usuário define normas, tokens (`fregex`), símbolos terminais/variáveis e regras ponderadas em XML:

```xml
<Rule id="1" typeName="Main" sourceName="Initial" pertinence="1" default="true">
  <Description><![CDATA[Initial=>dog get ball]]></Description>
</Rule>
<Rule id="3" typeName="Main" sourceName="Initial" pertinence="0.9" idRuleParent="1" default="false">
  <Description><![CDATA[Initial=>get dog ball]]></Description>
</Rule>
```

## Exemplo: Recuperando Erros Léxicos e Sintáticos ao Mesmo Tempo

Ao processar a frase incorreta `"geet dog ball"`, o compilador executa:
1. **Etapa léxica:** Reconhece `"geet"` como o token `get` com pertinência **`0,8`** (custo de remover um caractere extra).
2. **Etapa sintática:** Casa `"get dog ball"` na Regra #3 (`pertinence="0.9"`) e corrige automaticamente para a regra pai #1 (`"dog get ball"`).
3. **Pertinência total:** Aplica a norma configurada (`0,8 × 0,9 = 0,72`) e entrega a sentença corrigida junto com a árvore sintática.

Mesmo entradas bem degradadas como `"ogo geet balll"` ainda são analisadas e pontuadas (`0,3072` de pertinência total) em vez de abortarem no primeiro caractere inválido.

## Prova de Conceito: Consulta Facilitada em Banco de Dados

Para validar todas as camadas em uma aplicação real, construí uma ferramenta desktop de consulta em banco de dados voltada para usuários sem conhecimento de SQL. Com uma gramática fuzzy em português, o framework traduziu:

- **Entrada (com erro de digitação + condição invertida):** `"Clientee sendo 1 maior que Codigo"`
- **SQL corrigido e compilado:** `SELECT * FROM CLIENTE WHERE id > 1`

A análise léxica corrigiu `"Clientee"` → `"Cliente"`, enquanto a análise sintática fuzzy entendeu a inversão `"1 maior que Codigo"` → `"codigo maior que 1"`, destacando a correção sugerida em tela antes de executar a consulta.

## A Solução, Projeto por Projeto

O repositório no GitHub é uma solution do Visual Studio de 2015, e a lista de projetos é quase um sumário da tese:

- `CompilerWithFuzzy.Core` - as abstrações compartilhadas sobre as quais os outros projetos são construídos.
- `CompilerWithFuzzy.AutomaFuzzy` - os autômatos finitos fuzzy e o motor de regex fuzzy.
- `CompilerWithFuzzy.GrammarFuzzy` - o modelo de gramática e a leitura das gramáticas declarativas em XML.
- `CompilerWithFuzzy.Compiler` - as estratégias léxicas e as análises sintáticas LR(1) e CYK.
- `CompilerWithFuzzy.Examples` - as gramáticas de exemplo e a aplicação de consulta SQL facilitada.
- `CompilerWithFuzzy.Compiler.Tests` - o projeto de testes, porque até um TCC de 2015 merece testes.
- `CompilerWithFuzzy.Logger` - o log, separado para os algoritmos continuarem legíveis.

Em volta: `grammarsV4/` com as gramáticas XML, `Documentos/` com a tese e `Librarys/`, `packages/` e `.nuget/` com dependências vendorizadas - além de um `clean.bat`, porque é claro que existe um arquivo batch do Windows. Em 2015, restaurar pacotes NuGet nem sempre era garantido, então dependências binárias moravam ao lado do código.

Essa estrutura é a tese em miniatura: separar a teoria fuzzy (autômatos, gramática) do pipeline do compilador, manter os exemplos fora do motor e deixar tudo configurável por XML em vez de hardcoded.

## Reflexões

Mais de uma década depois, esse TCC ainda ecoa na forma como penso engenharia de software — desde parsers customizados em produção (como um parser Lucene em C# com Irony no [TRF3](resume-pt.html)) até ferramentas resilientes para o dia a dia. Até as três citações da epígrafe do trabalho (Provérbios 19:8, *Romeu e Julieta* de Shakespeare e Lotfi A. Zadeh) continuam comigo na página [Sobre](about-pt.html).

## Páginas Relacionadas

- Página do projeto e código-fonte: [Compiler With Fuzzy](projects-compiler-with-fuzzy-pt.html)
- Meu TCC do MBA em Gestão de Projetos pela USP/Esalq: [Aquisição em Projetos de TI: O Processo Decisório em Startups sob Restrição Orçamentária](posts-aquisicao-projetos-ti-startups-restricao-orcamentaria.html)
- Trajetória completa: [Currículo](resume-pt.html) · [Sobre](about-pt.html)
