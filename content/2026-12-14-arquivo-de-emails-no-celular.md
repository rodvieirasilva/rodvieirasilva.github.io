---
language: pt
stream: posts
title: "Como Faço Backup do Meu Homelab no Celular: 150 Mil E-mails em 5 GB"
slug: arquivo-de-emails-no-celular
date: 2026-12-14
translates: posts-mail-archive-on-the-phone
extra:
  image: static/posts/covers/posts-arquivo-de-emails-no-celular.png
  mermaid: true
tags: homelab, android, termux, magisk, email, mbsync, deduplicacao, rust
description: Cinco caixas de e-mail, 150 mil mensagens e logins OAuth2 que só o Thunderbird tem - arquivados por um Moto G8 Power com root e deduplicados de 15 GB para 5 GB com hardlinks.
---

A simulação disse zero duplicatas. Errou por 10 GB.

Eu tinha acabado de mover toda a rotina de e-mail para a área do root no celular, apontei o deduplicador para 145.415 arquivos de e-mail e recebi de volta: *0 arquivos redundantes*. Dois terços do arquivo eram os mesmos bytes com nomes diferentes - mas só depois que eu encontrei a única linha que tornava cada cópia única.

## De onde isso veio

A máquina sempre ligada do meu homelab é um **Moto G8 Power** com root, rodando Android 11, Magisk e Termux - DNS, DHCP, proxy reverso, SSH, as APIs de mensagens. Eu já conté [a mudança do DragonBoard para ele](posts-homelab-do-dragonboard-ao-motog8power.html), e tudo está catalogado no projeto [HomeLab: Moto G8 Power Home Server](projects-homelab-motog8power-pt.html).

Este é o primeiro trabalho em que o celular não só serve alguma coisa - ele *guarda* alguma coisa: um arquivo de todos os meus e-mails, de cinco caixas, com a estrutura de pastas de cada uma.

## Cinco caixas atrás de uma interface gráfica

As contas estão espalhadas entre Gmail e Microsoft, e todas são só OAuth2 - não existe mais login por senha. Os logins moram no **Thunderbird** do NAS, que é um aplicativo gráfico que quer centenas de megabytes de RAM. O celular tem 4 GB e nenhuma tela.

O que o celular precisa não é de um cliente de e-mail, mas de um buscador: o **mbsync** (do isync) fala IMAP e grava Maildir - um arquivo por mensagem, entrega atômica, sem banco de dados.

O detalhe é o OAuth2. O mbsync precisa de XOAUTH2, e o pacote `isync` do Termux é compilado sem SASL. O libsasl do Termux também não tem o plugin XOAUTH2. Então eu compilei os dois no celular: `cyrus-sasl-xoauth2` e o isync com `--with-sasl`. Os refresh tokens saem do perfil do Thunderbird para um arquivo JSON, e um pequeno auxiliar renova o token de acesso quando preciso - gravando de volta o refresh token novo quando o provedor troca o antigo.

Aí veio o bug específico do celular: o mbsync funcionava por um tempo e abortava no Android sem motivo aparente. O culpado era a bionic - um `%n` em format string, que a libc do Android trata como erro. A correção vive no meu fork: [rodvieirasilva/isync](https://github.com/rodvieirasilva/isync), branch `android`, o isync upstream mais o patch.

## Uma rotina que sobrevive às próprias falhas

A sincronização roda no cron a cada 15 minutos, sob `flock` para nunca haver duas ao mesmo tempo, e manda alerta no WhatsApp pelo waxum quando falha. Chegar aí exigiu arrumar uma série de coisas:

- **Execução morta envenenava a próxima.** Cada execução tem limite (50 minutos), e um mbsync morto deixa um `.mbsyncstate.journal` pela metade - depois disso o mbsync recusa aquela caixa para sempre. O journal só registra a transação em andamento, então o script agora detecta o erro, apaga o journal e tenta de novo uma vez.
- **A checagem de atualização mentia sempre.** Ela comparava `v1.5.1` com `1.5.1` e sempre dizia que havia versão mais nova. Tirar o `v`, e também comparar o branch do fork com o submódulo.
- **Uma conta matava a vez das outras.** O `mbsync -a` processa os canais em ordem, então a maior conta consumia a janela inteira e as demais nunca jogavam. Agora é uma execução por conta, cada uma com uma fatia igual do orçamento.
- **Só a INBOX não bastava.** Agora todas as caixas são espelhadas (`Patterns *` com `Create Near`): Enviados, POP, Spam, Notas, Lixeira, o All Mail do Gmail e cada pasta de etiqueta. Pastas novas no servidor entram sozinhas, e nada é nunca apagado.

Não é projeto de uma tarde: a primeira sincronização de 150 mil mensagens levou dias, picada em janelas de 50 minutos, e o ajuste fino tomou mais alguns serões.

## O arquivo tinha que ir para a área do root

O UBack é o aplicativo de backup com root que uso para o NAS (já apareceu [aqui](posts-uback-android-backup.html)). O processo `su` dele herda as categorias SELinux do app, e o armazenamento privado do Termux fica numa categoria MLS que o app não tem - então o `tar` falha com *No such file or directory* mesmo como root. O `/data/adb` é outra história: o UBack já faz backup dos outros serviços a partir de lá.

Então o Maildir, o estado da sincronização, a configuração e os tokens OAuth foram para `/data/adb/mailbackup`, e a sincronização inteira agora roda como root. O Termux fica só com o gatilho do cron:

```cron
*/15 * * * * su -c /data/adb/mailbackup/run-mail-sync.sh
```

A migração copiou 54.833 arquivos (3,8 GB) com tar, comparou a contagem de arquivos *e* o total de bytes com a origem, e só então apagou a árvore antiga.

## Os 10 GB que voltaram

O Gmail guarda a mensagem uma vez por etiqueta, mais o All Mail - então um espelho literal de todas as pastas guarda a maioria das mensagens duas ou três vezes. Esse é o preço de manter a estrutura, a não ser que as cópias possam compartilhar o armazenamento.

```mermaid
flowchart LR
  A[Servidores IMAP<br/>5 contas] -->|XOAUTH2| B[mbsync<br/>como root]
  B --> C[Maildir<br/>/data/adb/mailbackup]
  C --> D[fclones<br/>hardlinks diários]
  D --> E[UBack]
  E --> F[NAS SMB]
```

**Symlinks?** Não. Dois canais do mbsync escreveriam seus arquivos de estado no mesmo diretório, e o rclone - a outra coisa que lê o arquivo - ignora symlinks por padrão: um backup que parece completo e não é.

**Hardlinks?** Sim. Um inode, vários nomes. O mbsync só cria, renomeia e apaga nomes, nunca reescreve conteúdo; todo leitor enxerga um arquivo normal; o UBack envia cada nome; o modo crop apaga um nome e os outros continuam lá.

Hardlinks precisam de um deduplicador. O **fclones** não tem release para ARM64 nem pacote no Termux, então eu o compilei no notebook com cargo, usando o Zig como compilador C para o código NEON do blake3, e empurrei o binário estático musl para o celular.

Aí a primeira simulação não achou *nada* - porque o Gmail acrescenta um cabeçalho de rastreio `X-TUID` aleatório a cada busca. Duas cópias da mesma mensagem diferem exatamente por essa linha:

```text
32c32
< X-TUID: OEFHmfEQKkf8
---
> X-TUID: 4mqg47q/IaAI
```

A rotina de deduplicação agora tira esse cabeçalho - de forma incremental, com um arquivo marcador - e na passada seguinte o fclones encontrou **94.627 arquivos redundantes: 10,2 GB de volta**. 128.640 dos 145.513 arquivos agora são hardlinks. Também troquei o hash usado para linkar por blake3: um hash não criptográfico de 128 bits decidindo quais e-mails se fundem não é onde eu quero uma colisão.

Roda todo dia no cron, pegando o mesmo `flock` da sincronização, com cache de hashes persistente para só recalcular o que mudou.

## O que aprendi

- *Idêntico* é uma afirmação, não um fato. Um cabeçalho injetado pelo servidor pode esconder uma vitória inteira de deduplicação - e deixar a simulação confiantemente errada.
- Escolha a primitiva pelo que as ferramentas fazem com ela: hardlinks são invisíveis para todo leitor, symlinks são armadilha silenciosa de perda de dados em backup.
- Mudar para a área do root não é só um chmod: o supervisor precisa poder matar os próprios filhos. Um mbsync como root órfão de um supervisor no Termux não pode ser morto por ele - por isso a rotina inteira foi para o root, não metade.
- Migre por números: contagem de arquivos e de bytes antes de apagar qualquer coisa.

## O que vem agora

O backup deste arquivo para o NAS pelo UBack é a outra metade - e um post próprio. Depois disso: retenção. Quando o arquivo crescer além do celular, o `MaxMessages` mantém uma janela no aparelho enquanto o NAS guarda tudo, e as contas continuam se multiplicando.
