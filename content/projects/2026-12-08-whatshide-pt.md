---
title: WhatsHide
slug: whatshide-pt
date: 2026-12-09
language: pt
translates: projects-whatshide
tags: typescript, chrome-extension, privacy, playwright
description: Extensão Chrome Manifest V3 (1.000+ usuários na Chrome Web Store) para ocultar conversas privadas no WhatsApp Web com filtros por palavras-chave e proteção por senha.
extra:
  since: "2016"
  language: TypeScript
  repo_url: https://github.com/rodvieirasilva/whatshide
  home_url: https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews
  image: static/projects/whatshide.png
  technologies: ["TypeScript", "Chrome MV3", "Vite", "Vitest", "Playwright", "Axe WCAG", "i18n"]
  badge: "1.000+ usuários"
  featured: true
---

**WhatsHide** é uma extensão **Chrome Manifest V3** leve e open-source que oculta conversas privadas no WhatsApp Web usando filtros por palavras-chave e proteção opcional por senha — construída com **Vite + TypeScript** e **zero dependências em tempo de execução**.

## Destaques

- **Filtragem Instantânea:** Oculta ou exibe conversas em tempo real usando `MutationObserver` e `chrome.storage.onChanged` (ignorando acentos e maiúsculas/minúsculas).
- **Interface Acessível e Localizada:** Temas claro e escuro, navegação por teclado, acessibilidade verificada com `@axe-core/playwright` e i18n completo (`en`, `es`, `pt_BR`, `pt_PT`).
- **Bloqueio Opcional por Senha:** Proteja sua lista de palavras-chave com senha configurável a qualquer momento.
- **Privacidade em Primeiro Lugar:** Todas as configurações ficam localmente no `chrome.storage.sync`, com assets locais empacotados e link direto para o release no rodapé.

## Desafios e Soluções na Modernização (v3.0)

Modernizar uma extensão de 2016 (originalmente feita com [jQuery](https://jquery.com/), [AngularJS](https://docs.angularjs.org/), [Bootstrap 3](https://getbootstrap.com/) e [Glyphicons](https://glyphicons.com/)) para **Manifest V3** com zero dependências trouxe vários desafios práticos:

1. **Eliminando o Flicker na Lista Virtualizada do WhatsApp Web:** Trocar o polling de 1 segundo por `MutationObserver` fez conversas ocultas piscarem quando o virtualizador React do WhatsApp Web sobrescrevia o atributo `style` (`transform: translateY(...)`) ou limpava temporariamente o `textContent` durante re-renderizações. A solução combinou uma folha de estilo injetada (`[data-whatshide-hidden="true"] { display: none !important; }`), `MutationObserver` observando atributos com trava contra reentrância (`isApplying`) e proteção contra texto vazio transitório — tudo coberto por testes de regressão.
2. **Build Sem Dependências e Automação de Mídia:** Todo o código de UI foi reescrito em TypeScript estrito, CSS puro (temas claro/escuro) e SVGs locais (~34 KB no `.zip` final). O comando `mise run media` gera automaticamente ícones PNG e `favicon.ico` a partir do `logo.svg`, produz capturas de tela localizadas (`en`, `pt-BR`, `pt-PT`, `es`) + `demo.gif` com Playwright e `ffmpeg`, e organiza os textos da Chrome Web Store.
3. **Chrome Web Store API v2 com Service Account:** Migração do fluxo legado `v1.1` (OAuth2 com refresh token interativo) para a **Chrome Web Store API v2** com Service Account do Google Cloud e assinatura JWT RS256 usando apenas `node:crypto`.
4. **Qualidade, Acessibilidade e Segurança:** Verificação contínua com [Biome](https://biomejs.dev/) (zero warnings), `tsc --noEmit`, [knip](https://knip.dev/), [Vitest](https://vitest.dev/) (`>= 80%` de cobertura, ~96,9% atingidos), [Playwright](https://playwright.dev/) E2E + [`@axe-core/playwright`](https://github.com/dequelabs/axe-core), remoção de `data-testid` em produção e varredura [Gitleaks](https://gitleaks.io/) - inclusive dentro do `.zip` final.

## Na Mídia

- Destaque no **TechTudo**: [WhatsHide some temporariamente com conversas do WhatsApp Web](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml)

## Artigo Relacionado

- [Modernizando o WhatsHide: do jQuery (2016) a uma extensão Manifest V3 sem dependências](posts-modernizando-whatshide-extensao-chrome.html)
- [Voltando no Tempo: WhatsHide (2016)](posts-voltando-no-tempo-whatshide.html)
