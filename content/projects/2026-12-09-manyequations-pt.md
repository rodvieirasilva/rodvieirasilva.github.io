---
title: Many Equations
slug: manyequations-pt
date: 2026-12-08
language: pt
translates: projects-manyequations
tags: typescript, react, firebase, math, pwa, playwright
description: Aplicação web interativa para estudar, calcular, plotar e compartilhar mais de 47 equações de matemática e física — feita com React 19, KaTeX, Chart.js e Firebase Spark (R$ 0/mês), com suporte completo a EN/PT-BR/ES e acesso offline por equação.
extra:
  language: TypeScript
  repo_url: https://github.com/rodvieirasilva/manyequations
  home_url: https://manyequations.web.app
  image: static/projects/manyequations.png
  technologies: ["React 19", "TypeScript", "Vite", "Tailwind CSS v4", "TanStack Router", "TanStack Query", "KaTeX", "Chart.js", "mathjs", "Firebase", "Vitest", "Playwright"]
  featured: true
---

**Many Equations** é uma plataforma open-source interativa para **estudar, criar, calcular, plotar e compartilhar** equações matemáticas e científicas — rodando a **custo zero no plano Firebase Spark** com 47 fórmulas prontas de matemática e física, calculadora instantânea por variável, gráficos interativos, curtidas/favoritas e suporte offline por equação.

## Destaques

- **47 Equações Integradas (com raízes no app Android de 2011):** Inclui fórmulas clássicas de matemática, geometria, finanças, eletricidade e **27 equações de física importadas diretamente do app Android original de 2011** (cinemática, dinâmica, hidrostática, termologia e óptica) — pesquisáveis por nome, variável, fórmula ou `#tag`.
- **Calculadora Instantânea & Gráficos Interativos:** Expanda qualquer variável para calculá-la com segurança via `mathjs` (sem `eval`), plote curvas com controles agrupados do eixo X, botão **Inverter X ⇄ Y**, constantes fixas e unidades do SI ou personalizadas traduzidas.
- **Internacionalização Reativa (`EN`, `PT-BR`, `ES`):** Trocar o idioma no cabeçalho atualiza instantaneamente todas as páginas, formulários, modais, toasts, unidades nos eixos do gráfico, sugestões de busca, títulos (como *Fórmula de Bhaskara* em `pt-BR`), nomes de variáveis e descrições sem recarregar — além de tags de idioma livre (`[lang=código]...[/lang]` ou `<!-- lang:código -->...<!-- /lang -->`).
- **Favoritas & Acesso Offline por Equação:** Curta equações com atualizações atômicas `arrayUnion`/`arrayRemove` no Firestore ou salve equações individuais para uso offline (`localStorage` + Service Worker + persistência IndexedDB do Firestore), acessíveis nas abas **Favoritas** e **Offline**.
- **Pronto para IA e Compartilhamento Social:** Copie Markdown formatado para LLMs, exporte JSON, exponha JSON-LD `MathSolver` (Schema.org) e gere cards Open Graph individuais por equação.

## Modernização & Desafios de Engenharia (v2.0 → v2.1)

Modernizar o Many Equations a partir da v1 web (e resgatar 34 equações do código Java/Android de 2011) em uma SPA moderna de custo zero trouxe desafios técnicos interessantes:

1. **Open Graph por Equação a Custo Zero (Sem Cloud Functions):** Crawlers de redes sociais não executam SPAs e o plano Spark não inclui Cloud Functions pagas. Resolvemos isso em tempo de build com `scripts/generate-og.mjs` (`sharp`), gerando um PNG `1200×630` e HTML estático `/equations/<id>/index.html` com metadados para cada equação durante o deploy no GitHub Actions.
2. **Conteúdo Multilíngue Compatível com o Schema Legado & Sincronização do Firestore:** Para preservar a compatibilidade com documentos antigos do Firestore (`createAt`, `updateAt`, `author_uid`, `mathValue`, `variables[].toCalc`), codificamos títulos, descrições e nomes de variáveis multilíngues nos próprios campos de texto com tags `<!-- lang:código -->...<!-- /lang -->`. Em produção, descobrimos que o Firestore ainda tinha documentos antigos sem tradução enquanto o E2E local passava nos fixtures — sincronizamos todas as 47 equações no Firestore e criamos um teste E2E que valida cada uma nos três idiomas.
3. **Troca de Idioma 100% Reativa Sem Recarregar:** Inicialmente, telas secundárias (`Nova/Editar Equação`, modal de variável, telas de autenticação), chips de busca e unidades nos eixos do Chart.js não reagiam à troca de idioma. Auditamos todas as rotas, conectamos `useLocale()` em cada componente e adicionamos `locale` às dependências do gráfico.
4. **Armadilhas de CSS com KaTeX e Mobile:**
   - `overflow-x: auto` em símbolos KaTeX inline fazia o navegador computar `overflow-y: auto` (especificação CSS Overflow), criando barras de rolagem verticais em variáveis com subscrito/descendente como `q_1` e `q_2`. Remover `overflow-x-auto` no modo inline eliminou o problema.
   - Fórmulas em display dentro de containers flex encolhiam ao tamanho do conteúdo, fazendo `\sqrt{a^2 + b^2}` gerar scroll horizontal pela sobra do SVG do KaTeX — corrigido com `w-full max-w-full text-center`.
   - O menu de compartilhamento saía da tela em celulares (`390px`) e tablets (`768px`); implementamos alinhamento dinâmico via `getBoundingClientRect()` validado no Playwright.
5. **Offline por Equação & Acessibilidade WCAG 2.1 AA:** Ao mover a opção de salvar offline para cada equação (junto ao botão de curtir), refatoramos `EquationCard` de um único `<Link>` para um `<article>` com controles irmãos, evitando violações `nested-interactive` no `@axe-core/playwright`.
6. **Código Enxuto & Qualidade Automatizada:** Eliminamos um arquivo gerado `demo-equations.json` de ~3.000 linhas carregando `src/data/demo-equations/*.json` diretamente via `import.meta.glob`, dividimos o E2E monolítico em 5 specs focados (incluindo testes reais offline com `context.setOffline(true)`), extraímos componentes grandes mantendo todos os arquivos abaixo de 290 linhas, removemos `data-testid` do build final e garantimos cobertura >=80%, `knip`, `jscpd` e `gitleaks` via `mise run verify`.

## Artigo Relacionado

- [Reescrevendo o Many Equations: do Angular 10 (2020) ao React 19 + TanStack (2026)](posts-reescrevendo-many-equations-angular-para-react.html)
- [Voltando no Tempo: as Primeiras Versões do WhatsHide (2016) e do Many Equations (2020)](posts-voltando-no-tempo-primeiras-versoes-whatshide-manyequations.html)
