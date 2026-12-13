---
title: Bem-vindo à Minha Nova Casa na Web
slug: bem-vindo-ao-meu-novo-site
stream: posts
date: 2026-12-09
extra:
  image: static/posts/covers/posts-bem-vindo-ao-meu-novo-site.png
language: pt
translates: posts-welcome-to-my-new-home-on-the-web
tags: meta, marmite, web, mise, playwright
description: Como reconstruí rodvieirasilva.github.io com Marmite, mise, testes E2E com Playwright, Gitleaks, suporte EN/PT-BR e os desafios técnicos resolvidos no caminho.
---

Depois de anos deixando este repositório praticamente parado, reconstruí **rodvieirasilva.github.io** do zero como um espaço organizado para meus projetos, histórico profissional e anotações técnicas.

## Por que Marmite + mise?

Eu queria um gerador de sites estáticos rápido, minimalista e simples de manter em Markdown puro. O [Marmite](https://github.com/rochacbruno/marmite) (escrito em Rust) entrega builds em binário único, templates Tera, streams, metadados multilíngues, feeds RSS/JSON, sitemap e busca integrada com Fuse.js. Combinado ao **mise** (`mise.toml`), todas as ferramentas (`marmite`, `node` e `gitleaks`) e tarefas de build, testes, segurança e geração de mídia ficam centralizadas e reproduzíveis.

## O Visual

Inspirado no layout editorial em abas do [rdenadai.dev](https://rdenadai.dev/), criei um tema azul noturno estrelado (com alternância para modo claro), cabeçalho com arte ASCII, tipografia editorial serifada/sans e as três citações da epígrafe do meu TCC de Engenharia da Computação (*Framework para construção de compiladores com conceitos fuzzy*).

## O Site, na Prática

O repositório é pequeno o bastante para entender numa tarde:

- `content/` - cada post em Markdown, em pares EN/PT-BR ligados por `translates:`, mais `projects/`, `about`, `resume` e o trecho da hero.
- `templates/` - as sobrescritas Tera: `list.html` (home e streams), `content.html` (layout dos posts), `_build_info.html` (o rodapé com versão, SHA do commit e timestamp UTC).
- `static/` - `blue-romantic.css` e `blue-romantic.js` para o tema, além do `webmcp.js`.
- `seo/` - `robots.txt`, `favicon.ico`, `llms.txt` e o manifest, copiados para `site/` depois que o Marmite roda.
- `tests/unit` - testes Node sobre o site gerado (páginas, feeds, índice de busca, tags de SEO, cards de projeto).
- `tests/e2e` - Playwright em viewports de desktop, tablet e celular, com checagens WCAG 2.1 AA e política de zero avisos no console.
- `scripts/` - stamp de release, servidor local, geração de mídia e capas de post.

Dois streams mantêm o site organizado: `posts` é a história (blog, archive, RSS) e `projects` é o catálogo (`/projects.html`, paginado em nove entradas por idioma). Tudo é Markdown puro, e tudo é verificado pelo build e pelos testes.

## Desafios e Aprendizados no Caminho

Construir e automatizar o site de ponta a ponta trouxe desafios técnicos bem concretos — e os testes automatizados ajudaram a pegar quase todos eles na hora:

1. **Limpeza do Histórico Git Legado**
   Antes de começar o site novo, o repositório ainda guardava uma pasta antiga do `pje-fluxo` (com `node_modules` versionado) e commits antigos de `test.xml`. Extraí o [pje-fluxo](projects-pje-fluxo-pt.html) para seu próprio repositório com testes unitários e E2E, Gitleaks, `mise` e CI/CD no GitHub Actions, movi o `test.xml` para fora, reescrevi o histórico do `rodvieirasilva.github.io` para um commit inicial limpo e removi branches obsoletas antes de publicar.
2. **Sobrescrita de Arquivos Estáticos Embutidos no Marmite**
   Logo no primeiro teste E2E com Playwright, o botão de tema não respondia. Ao inspecionar `site/static/`, descobri que o tema padrão embutido do Marmite sobrescrevia `custom.css` e `custom.js` com arquivos vazios de 0 bytes. Renomear os assets para `blue-romantic.css` e `blue-romantic.js` eliminou o conflito definitivamente.
3. **Conflito de Scripts e Alternância de Tema**
   A verificação de `pageerror` no E2E pegou o `marmite.js` lançando `Cannot read properties of null (reading 'addEventListener')` por esperar elementos do cabeçalho padrão e forçando `data-theme="light"` no Chromium headless. Remover o `marmite.js` desnecessário e sincronizar `picoPreferredColorScheme` no `blue-romantic.js` zerou os erros de console e eliminou qualquer *flash* de tema.
4. **Transformando Projetos em Posts Nativos (`stream: projects`)**
   Em vez de uma página estática de projetos, cada projeto virou um post próprio em `content/projects/` com `frontmatter.yaml` compartilhado, imagens de preview, badges de tecnologias e links diretos para a página do projeto e o GitHub. A flag `--check-internal-links true` do Marmite identificou imediatamente que subpastas recebem o prefixo `projects-` no slug, mantendo todos os links internos validados no build.
5. **Filtro Bilíngue EN / PT-BR e Escopo no Tera**
   Ao adicionar traduções completas em PT-BR (`language: pt` + `translates:`), esbarrei em dois detalhes do Tera: posts no idioma padrão vinham com string vazia `""` em vez de `null` (fazendo `| default(value="en")` não disparar) e `{% set %}` dentro de `{% if %}` ficava restrito ao escopo do bloco. Usar a expressão inline `{% if project.language == 'pt' %}pt{% else %}en{% endif %}` resolveu a filtragem na Home e na página de Projetos.
6. **Busca Integrada com Fuse.js e Scroll Duplo**
   Habilitar `enable_search: true` e `search_show_matches: true` ativou busca instantânea no cliente com trechos destacados em `<mark>` em inglês e português. Dois ajustes deixaram tudo redondo: registrar o MIME type `.mjs` no servidor local de testes (`scripts/serve-site.mjs`) para o módulo `fuse.basic.min.mjs` carregar no Playwright, e remover o `overflow-y: auto` duplicado em `#marmite-search-bar-result` para eliminar a barra de rolagem dupla.
7. **Verificação Contínua e Geração Automática de Mídia**
   Todo push executa **Gitleaks**, build do Marmite com checagem de links internos, testes unitários de integridade e testes E2E em **Playwright** antes de publicar `./site` no GitHub Pages via GitHub Actions — além das tarefas `mise run media` que geram o screenshot e o GIF do README automaticamente com Playwright + `ffmpeg`.
8. **Arquivos de SEO que o Marmite Quer Para Si**
   Colocar `robots.txt` e `favicon.ico` em `static/` parecia natural, mas o Marmite sobrescreve os dois na saída. Agora eles moram em `seo/` e são copiados para `site/` depois do build - um detalhe pequeno que decide se os buscadores veem o robots de verdade ou o padrão do gerador.
9. **O Bug do Ponto-Dígito**
   O Marmite reescreve sequências `.<dígito>` em texto cru de template, então uma versão escrita como `v1.0.0` saía como `v1[0].0`. O script de stamp de release contorna isso com concatenação de strings do Tera (`{{ "v1" ~ "." ~ "0" ~ "." ~ "0" }}`). A lição é geral: teste a saída, não o template.

## Próximos passos

Vou continuar usando este espaço para documentar projetos, compartilhar notas sobre Rust, Linux, arquitetura cloud e FinOps, e manter meu currículo atualizado em português e inglês.
