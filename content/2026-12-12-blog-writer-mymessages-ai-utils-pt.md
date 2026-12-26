---
language: pt
stream: posts
title: "Deixei a IA Ler Anos das Minhas Conversas para Aprender Meu Jeito - e Tive que Apagar Quase Tudo"
slug: blog-writer-mymessages-ai-utils-pt
date: 2026-12-12
extra:
  image: static/posts/covers/posts-blog-writer-mymessages-ai-utils-pt.png
  mermaid: true
translates: posts-blog-writer-mymessages-ai-utils
tags: ai, mcp, mymessages, ai-utils, privacidade, skills, rust
description: Como liguei o MCP do mymessages ao meu agente, deixei ele ler anos do meu próprio histórico de conversas para aprender como eu escrevo, e peguei um erro de privacidade antes que qualquer coisa chegasse ao skill público blog-writer.
---

Quase publiquei as minhas próprias conversas privadas.

Tudo começou com uma ideia tentadora: meu agente já tem um MCP somente-leitura sobre anos do meu histórico de WhatsApp, Telegram e SMS - então por que não deixar ele ler como eu realmente escrevo e ensinar o skill blog-writer a soar como eu? A resposta envolveu um servidor MCP, um repositório pequeno de skills e um momento desconfortável em que tive que apagar quase tudo o que tinha acabado de escrever.

## De onde isso vem

Duas coisas antigas minhas se encontram aqui. O [mymessages](projects-mymessages-pt.html) é o meu cofre local de mensagens em Rust - ele indexa WhatsApp, Telegram e SMS em SQLite com busca full-text e vetorial, e fala MCP nativamente. O [ai-utils](projects-ai-utils-pt.html) é onde guardo meus skills reutilizáveis; escrevi sobre ele em [Construindo o ai-utils](posts-ai-utils-checklists-de-engenharia.html). Esta é a história de juntar os dois - e da regra que saiu disso.

## O problema

O skill blog-writer que eu tinha era competente, mas genérico: ele conhecia o site, as regras bilíngues, as regras de link, mas a seção de "voz" poderia descrever qualquer desenvolvedor. O que eu queria era a minha impressão digital - o jeito de começar por um momento concreto, admitir quando algo é difícil, ficar curioso pelo *porquê* por trás de uma ferramenta, e citar um número em vez de um adjetivo.

A fonte óbvia é a minha própria escrita. E o lugar óbvio para encontrá-la é o cofre. O detalhe: histórico de conversa não é manual de estilo. Ele também tem nomes, famílias, empregadores, piadas, reclamações e muita coisa que foi dita para poucas pessoas e deve ficar com essas poucas pessoas.

## As tentativas

**1. Instalar o MCP.** O mymessages já expõe um endpoint MCP somente-leitura (`POST /v1/mcp`) ao lado da API REST, e a própria documentação dele mostra a configuração para cada cliente. No ai-utils escrevi um script que registra todos os servidores MCP que uso no OpenCode e no Antigravity pelas CLIs de cada um, e uma tarefa `mise` que instala todos os MCPs e todos os skills de uma vez:

```bash
mise run install   # -> install-mcp.sh + install-skills.sh
```

Conferir que estava vivo foi a primeira surpresa boa: uma única chamada `get_vault_stats` pelo MCP voltou com **1.198.951 mensagens em 3.324 conversas**.

**2. Achar os grupos certos.** `list_chats` com o nome de uma empresa ou projeto encontrou os grupos antigos de trabalho e as conversas diretas com ex-colegas. Depois `search_messages` com `is_from_me: true` e um `chat_id` devolveu só as *minhas* mensagens - exatamente o material que eu queria.

**3. Extrair os padrões, não as mensagens.** Lendo umas cem mensagens por conversa, a impressão digital ficou clara: eu parto de um momento vivido, não de uma definição; falo quando algo incomodou ou foi difícil; gosto do ângulo econômico ou humano; critico argumentos, não pessoas; parabenizo e agradeço pelo nome; e confio em números. Essa lista virou uma nova seção de estilo no skill.

**4. A parte que deu errado.** Para a seção de estilo parecer real, colei trechos curtos daquelas conversas como exemplos - uma piada sobre um ex-empregador, uma linha agradecendo um time, o nome de um grupo. Até listei os grupos que eu tinha buscado. Parecia tempero. Não era: o ai-utils é público, e aquelas linhas não eram minhas para publicar - algumas estavam em grupos com dezenas de outras pessoas, algumas mencionavam colegas e famílias pelo contexto.

O conserto foi uma revisão completa do arquivo: todo trecho citado e todo nome de empresa ou grupo removidos, os traços reescritos em termos gerais, e a lista de grupos tirada do skill. Depois um `grep` no repositório inteiro para garantir que não sobrou nada:

```console
$ grep -rn '<termos pessoais>' --exclude-dir=.git .
clean: no personal quotes or workplace/group names
```

**5. Escrever a regra.** Uma limpeza conserta o arquivo. Uma regra conserta o hábito. No `AGENTS.md` do ai-utils eu adicionei, logo abaixo da regra de segredos: este repositório é público, então nunca copie conteúdo de fontes privadas - histórico de conversas, exports do cofre, logs de sessão - incluindo mensagens pessoais literais, nomes de colegas ou familiares, nomes de grupos, telefones ou chat ids. Descreva a ideia em termos gerais. Na dúvida, parafraseie ou deixe fora e pergunte.

## O fluxo que finalmente funcionou

```mermaid
flowchart LR
  V[(cofre mymessages)] -->|"search_messages is_from_me"| A[agente]
  A -->|"extrair traços"| S[skill blog-writer]
  H[AGENTS.md] -->|"regra do repo público"| A
  S --> G{"grep por termos privados"}
  G -->|limpo| P[publicar]
  G -->|"achou"| R[remover e parafrasear]
  R --> G
```

O cofre alimenta o *entendimento*, o skill guarda só os *traços*, e a regra mais o `grep` filtram o que pode ser publicado.

## O que aprendi

- **Um servidor MCP é o formato certo para isso.** Ferramentas somente-leitura sobre os meus dados, argumentos tipados como `is_from_me` e `chat_id`, e nada precisa ser exportado para um arquivo - o agente consulta exatamente o que precisa.
- **Minerar dado privado é tranquilo; publicar não é.** O erro não foi ler minhas conversas. Foi copiar a textura delas para um arquivo público.
- **Generalize os exemplos.** "Eu cito números" ensina o estilo; o número real de uma conversa privada, não.
- **Escreva a regra junto do código.** Um item no `AGENTS.md` vale mais que uma boa intenção depois da limpeza.
- **Verifique com uma busca, não com a memória.** Eu achei que o arquivo estava limpo duas vezes antes de estar.

## Próximos passos

O skill blog-writer agora descreve a voz sem uma única linha privada, e todo skill do ai-utils passa pela mesma regra de repositório público antes de sair. O próximo passo é uma verificação pequena no `mise run lint` que sinalize padrões suspeitos - telefones, chat ids, ids `@lid` - em Markdown, para o `grep` ser automático em vez de algo que eu preciso lembrar.

O código fica no [ai-utils](https://github.com/rodvieirasilva/ai-utils) e o cofre no [mymessages](https://github.com/rodvieirasilva/mymessages); as páginas de projeto são [ai-utils](projects-ai-utils-pt.html) e [mymessages](projects-mymessages-pt.html).

A continuação dessa reflexão está em [Meu Bot Resumiu 12 Mil Mensagens de um Grupo em 30 Segundos — e Mudou Como Eu Vejo Conversas Privadas](posts-conversas-privadas-sao-uma-rede-social.html), depois de ver o quão rápido um agente no celular consegue traçar o perfil de grupos inteiros a partir do mesmo cofre.
