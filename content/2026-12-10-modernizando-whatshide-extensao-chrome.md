---
language: pt
stream: posts
title: "Modernizando o WhatsHide: do jQuery (2016) a uma extensão Manifest V3 sem dependências"
slug: modernizando-whatshide-extensao-chrome
date: 2026-12-10
translates: posts-modernizing-whatshide-chrome-extension
tags: chrome-extension, typescript, javascript, vite, testing
description: Como um plugin de WhatsApp Web de 2016 feito com jQuery e AngularJS virou uma extensão Manifest V3 sem dependências em tempo de execução, escrita em TypeScript com Vite, cobertura Vitest, testes de acessibilidade com Playwright e publicação automatizada na Chrome Web Store.
---

![Logo do WhatsHide sobre fundo escuro](/static/posts/whatshide/cover.png)

Uma extensão do Chrome para esconder conversas do WhatsApp Web parece projeto de fim de semana — e, em dezembro de 2016, o WhatsHide era exatamente isso: um `manifest.json`, uma cópia do [jQuery](https://jquery.com/), uma cópia do [AngularJS](https://docs.angularjs.org/) e um popup com uma lista de checkboxes. Dez anos depois, é uma extensão Manifest V3 com mais de 1.000 usuários na [Chrome Web Store](https://chromewebstore.google.com/detail/whatshide/hooppjkiofnpgbmokmcpppihhjdmjlbk/reviews), nenhuma dependência em tempo de execução e uma esteira de release que envia e publica versões pela Chrome Web Store API v2.

Este post conta a história da modernização em alto nível. A [página do projeto WhatsHide](projects-whatshide-pt.html) traz os detalhes técnicos; aqui quero explicar como uma extensão de uma década chega de lá até aqui.

## O Ponto de Partida

O primeiro commit é de 09/12/2016 e traz só uma LICENSE e um README chamado *whatsapphidechat*: "Small plugin for chrome that hides whatsapp web chats that contain some specific word". A aplicação entrou no mesmo dia: Manifest V2, jQuery 3.1.0, AngularJS e um content script que varria a lista de conversas a cada 100 ms, escondendo qualquer conversa cujo texto contivesse uma das palavras-chave configuradas. Todo o estado ficava no `chrome.storage.sync`.

Nos anos seguintes a extensão ganhou interface com [Bootstrap 3](https://getbootstrap.com/) e [Glyphicons](https://glyphicons.com/), suporte bilíngue e versões até a 1.6. Também foi destaque no [TechTudo](https://www.techtudo.com.br/dicas-e-tutoriais/2017/05/whatshide-some-temporariamente-com-conversas-do-whatsapp-web.ghtml) em 2017. Entre uma versão e outra, seguiu viva com manutenção mínima: quando o WhatsApp Web mudava o markup das conversas, um pequeno ajuste nos nomes de classe que ela casava já a colocava de volta ao ar. Em janeiro de 2024, a v2.0 migrou o manifest para a V3, já que o Chrome estava aposentando a V2 — mas o código por dentro continuava jQuery e AngularJS.

## Por Que Reescrever em Vez de Mais um Patch

O AngularJS está sem suporte desde 2022, o projeto não tinha build nem testes, e cada release era manual. O trabalho da extensão é simples — casar palavras-chave e alternar conversas —, então o risco real não está no popup, e sim na interação com a lista virtualizada em React do WhatsApp Web. Sem testes, cada mudança nessa interação era uma aposta.

A versão 3.0.0 (dezembro de 2026) trocou a stack inteira:

- **Build:** [Vite](https://vite.dev/) com TypeScript estrito, empacotando o popup, o content script e os módulos compartilhados.
- **UI:** tokens de CSS puro para temas claro e escuro, SVGs inline no lugar da fonte de ícones e i18n completo (`en`, `es`, `pt_BR`, `pt_PT`).
- **Runtime:** zero dependências — o `.zip` final tem cerca de 34 KB.
- **Organização do código:** `src/content` (seletor, filtro, ponto de entrada), `src/popup` (controller, estado, ícones, estilos) e `src/shared` (casamento de padrões, armazenamento, i18n, tipos, informações de build).

A parte mais delicada foi o content script. O laço de polling antigo deu lugar a um `MutationObserver` com folha de estilo injetada, para que conversas ocultas continuem ocultas mesmo quando o virtualizador do WhatsApp reescreve estilos inline. Uma trava de reentrância e uma proteção contra texto temporariamente vazio evitam o flicker da lista — os dois problemas que detalhei na página do projeto.

## O Content Script em Detalhe

O coração da reescrita é uma função pequena, `applyChatFilter`, e quase toda linha dela existe por causa de um bug que eu encontrei:

- **Folha de estilo injetada, não estilo inline.** A extensão adiciona `[data-whatshide-hidden="true"]{display:none !important;}` à página e marca as conversas com `data-whatshide-hidden="true"`. O virtualizador em React do WhatsApp reescreve atributos `style` o tempo todo; uma regra com `!important` sobrevive a isso, um `display:none` inline não.
- **`aria-hidden` junto.** Uma conversa oculta que continua na árvore de acessibilidade é uma mentira para leitores de tela, então o atributo entra e sai junto com o estado visual.
- **Proteção contra texto vazio passageiro.** Enquanto a lista recicla nós, uma conversa pode ficar vazia por um instante. O filtro mantém o estado anterior nessa janela em vez de fazer a conversa piscar de volta.
- **Coalescência com microtask.** O observer não filtra a cada mutação. Ele agenda um único `queueMicrotask`, e uma flag `isApplying` impede que o observer reaja às próprias mudanças que o filtro faz — o clássico laço de realimentação.
- **Ganchos para automação.** O documento ganha `data-whatshide-hidden-count` e `data-whatshide-active-keywords`, que é como os testes E2E verificam o comportamento sem raspar a interface.

## O Seletor que Quebra

O WhatsApp Web ofusca os nomes de classe — o seletor de fallback é literalmente `.lhggkp7q` —, então qualquer seletor fixo é uma bomba-relógio. O content script busca o seletor atual de um endpoint JSON pequeno (`api.jsonsilo.com`), com timeout de 5 segundos via `AbortController` e fallback offline. É a única chamada de rede da extensão, e o README diz isso explicitamente.

O casamento de palavras ganhou o mesmo cuidado: o `normalizeText` decompõe acentos com NFD, remove diacríticos, passa para minúsculas e transforma pontuação em espaço, então "João" casa com "joao". Uma palavra-chave de várias palavras exige todos os tokens, em qualquer ordem.

## Qualidade de Verdade, Não por Sorte

Ferramenta moderna só compensa quando é obrigatória. O repositório roda [Biome](https://biomejs.dev/) (zero warnings), `tsc --noEmit`, [knip](https://knip.dev/) para código morto, [Vitest](https://vitest.dev/) com piso de 80% de cobertura (hoje ~96,9%), testes ponta a ponta em [Playwright](https://playwright.dev/) com verificações de acessibilidade WCAG via [`@axe-core/playwright`](https://github.com/dequelabs/axe-core) e [Gitleaks](https://gitleaks.io/) — inclusive dentro do `.zip` empacotado.

## Publicando Sem Abrir o Navegador

A última peça frágil era o próprio release: a Chrome Web Store API v1.1 dependia de tokens de atualização OAuth2, exigia consentimento interativo no navegador e expirava em modo de teste. A v3.0.1 migrou a esteira para a Chrome Web Store API v2 com uma service account do Google Cloud, assinando um JWT RS256 com o `node:crypto` nativo do Node. O upload e a publicação agora rodam na CI, e um único comando `mise run media` recria os ícones, as capturas de tela localizadas da loja, o GIF de demonstração e os textos da listagem.

## Valeu a Pena?

O WhatsHide manteve a mesma promessa — esconder as conversas que você escolher — enquanto tudo por baixo mudou. Mantive o histórico antigo do git como referência de comportamento, escrevi testes em volta da integração frágil com o DOM e automatizei o que antes dependia da minha memória. É isso que modernização deveria significar: não adotar o framework mais novo, mas baratear a próxima década de mudanças.

## Páginas Relacionadas

- Projeto: [WhatsHide](projects-whatshide-pt.html)
- Voltando no tempo: [as primeiras versões do WhatsHide](posts-voltando-no-tempo-whatshide.html)
- O Many Equations passou pelo mesmo processo: [do Angular 10 ao React 19](posts-reescrevendo-many-equations-angular-para-react.html)
