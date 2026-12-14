---
language: pt
stream: posts
title: "O fim de semana em que gastei 40 milhões de tokens construindo meu homelab"
slug: um-fim-de-semana-de-40-milhoes-de-tokens
date: 2026-12-14
translates: posts-a-weekend-of-40-million-tokens
extra:
  image: static/posts/covers/posts-um-fim-de-semana-de-40-milhoes-de-tokens.png
tags: ai, homelab, rust, opencode
description: Dois dias, uma dúzia de projetos e cerca de 40 milhões de tokens de trabalho assistido por IA - do app de backup Android a este escritor de blog - tudo numa conta de teste da SubQ.
---

Abri as estatísticas de uso num domingo à noite e vi que tinha queimado uns **40 milhões de tokens** num fim de semana. Não foi scraping nem pipeline de dados: foi eu, um agente de código de IA e uma lista bem comprida de projetos pela metade.

## De onde isso veio

Eu faço a maior parte do meu trabalho paralelo em surtos, e este fim de semana foi um surto gigante. Tinha uma fila de repositórios "quase prontos" - um app de backup para Android, um widget da barra do Omarchy, uma ponte de webcam, um arquivo de e-mails num celular antigo - mais um blog que tinha ficado para trás. Normalmente cada um desses é uma noite. Desta vez sentei com o agente e emendei um no outro.

Este post é a retrospectiva: o que essa quantidade de trabalho assistido de fato rendeu, e o que custou.

## Os números

Do banco local do opencode (tudo na minha máquina, nada enviado a lugar nenhum para montar isto):

| O quê | Quanto |
| :--- | ---: |
| Mensagens do assistente | ~3,9 mil |
| Tokens de entrada | ~36,9M |
| Tokens de saída | ~1,3M |
| Tokens de raciocínio | ~1,5M |
| Tokens lidos do cache | ~1,44B |

O destaque é que a entrada domina - quase todo o volume é *contexto*: o repositório, os arquivos, a conversa, sendo relidos a cada turno. As leituras de cache são a mesma coisa contada de novo com desconto, e é por isso que a conta fica razoável apesar do número enorme. A saída, a parte que eu realmente leio, é uma fração mínima: 1,3M de tokens de texto e 1,5M de raciocínio em dois dias.

Essa proporção é a lição inteira do trabalho com IA: você paga para o modelo manter *tudo* em vista e recebe de volta um fio fino de decisões, diffs e explicações.

## O que os tokens construíram

Mais ou menos um projeto por meio dia. Os deste fim de semana:

- **O [UBack](posts-uback-backup-android.html)**, meu app de backup Android - o que eu confio com o celular que roda meu homelab.
- **O [SoundThis](posts-soundthis-streaming-de-audio-rust.html)**, transmitindo o áudio do meu desktop para qualquer navegador em Rust.
- **Um widget de controle de ventoinha** para a barra do Omarchy - o [plugin](posts-plugin-omarchy-barra-asus-fan.html) e o seu [projeto](projects-omarchy-asus-fan-pt.html).
- **O [PhoneCam](posts-phonecam-webcam-virtual-rust.html)**, transformando um Android em webcam do Linux.
- **O visualizador de fluxo do [pje-fluxo](posts-pje-fluxo-visualizador-jbpm.html).**
- **Um [arquivo de e-mails no celular](posts-arquivo-de-emails-no-celular.html)** - 150 mil e-mails deduplicados de 15 GB para 5 GB.
- **A [skill de escritor deste blog](posts-blog-writer-mymessages-ai-utils-pt.html)** e o post que você está lendo.

Cada um é uma história própria, com post próprio - os links acima levam lá. O que quero registrar aqui é o formato do fim de semana: quase nada do tempo foi digitando. Foi lendo o que o agente produzia, achando a premissa errada, e explicando o contexto que faltava.

## Obrigado, SubQ

Tudo isso rodou no **SubQ Savant**, numa **conta de teste da SubQ** - e essa é a razão honesta pela qual eu pude ser tão ganancioso com contexto neste fim de semana. Um trial é um presente estranho: ele deixa você agir como se a ferramenta fosse gratuita tempo suficiente para descobrir o que você faria de verdade com ela.

O que descobri é que usei menos como autocomplete e mais como um par muito paciente. A parte caríssima e lenta de um projeto raramente são os primeiros 80%; é o último 20%, onde o bug é a libc do bionic ou o dedupe diz zero duplicatas e erra por 10 GB. É exatamente aí que um modelo capaz de carregar um repositório inteiro na cabeça se paga - e exatamente aí que parei de olhar para o contador de tokens.

> Uma conta de teste não mostra só um produto. Ela mostra os seus próprios hábitos com ele. Terminei o fim de semana sabendo quais projetos eu vinha evitando porque exigiam mais contexto do que eu podia segurar sozinho.

Valeu à SubQ pelo trial - e ao [celular do meu homelab](projects-homelab-motog8power-pt.html), que serviu metade desse trabalho sem reclamar enquanto eu seguia.

## O que aprendi

- O orçamento de tokens vai para o *contexto*, não para a saída. Otimizar a conversa (menos arquivos, prompts mais enxutos, cache melhor) importa mais do que otimizar o texto.
- Um projeto por sessão vence cinco projetos intercalados - o agente fica num único modelo mental e eu fico num único modo de revisão.
- O último 20% é onde os tokens vão, e vale a pena: são os bugs que eu carregaria por meses.

## E depois

De volta aos fins de semana normais - mas com a fila menor e uma noção bem melhor de quando vale a pena passar um problema adiante. Os projetos acima estão todos na [página de projetos](projects.html) se você quiser as versões longas.
