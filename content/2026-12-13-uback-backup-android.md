---
language: pt
stream: posts
title: "UBack: Construindo um Backup Android em que Eu Realmente Confio"
slug: uback-backup-android
date: 2026-12-13
translates: posts-uback-android-backup
extra:
  image: static/posts/covers/posts-uback-backup-android.png
tags: android, flutter, dart, kotlin, smb, s3, backup, sha256
description: Como construí o UBack, um app Android de backup em Flutter e Kotlin para mídia e arquivos de WhatsApp e Telegram via SMB2/SMB3 e S3 - com verificação SHA-256 obrigatória na leitura de volta e uma regra de exclusão que nunca confia numa cópia não verificada.
---

Backup não é backup até você ler de volta. Foi essa frase que moldou o projeto inteiro. Eu tinha anos de fotos, mídia de WhatsApp e bancos de conversa morando num celular só, um NAS com espaço de sobra e uma gaveta cheia de ferramentas de sincronização que copiam arquivos e torcem. Queria um app Android que tratasse backup como transação: grava, verifica e só então apaga.

O resultado é o **UBack** (Ultimate Backup): um app Flutter/Dart com serviços nativos em Kotlin que faz backup de mídia, arquivos de mensageria e pastas para compartilhamentos SMB2/SMB3 ou armazenamento compatível com S3. É open source em [rodvieirasilva/uback](https://github.com/rodvieirasilva/uback), e esta é a história das decisões dentro dele.

## O Problema do "Copia e Reza"

Backup de celular falha de jeitos entediantes. O arquivo chega truncado numa transferência de Wi-Fi instável. O rename acontece antes dos dados serem descarregados. O destino está cheio, e a ferramenta reporta sucesso porque só checou se a chamada de escrita retornou. Aí você apaga o original.

Então o app tem um invariante em torno do qual todo o resto se dobra: cada upload é escrito em `<target>.uback.tmp`, o tamanho remoto e o SHA-256 completo em streaming são lidos de volta, e só então o arquivo é renomeado atomicamente para `<target>`. No modo Crop, a exclusão local acontece estritamente depois dessa verificação. Com múltiplos destinos, a exclusão só acontece no destino final, depois que todas as cópias anteriores deram certo.

A mesma regra protege o que nunca deve ser apagado: bancos do WhatsApp e snapshots do aparelho (contatos, SMS, chamadas) são estritamente somente leitura, mesmo no modo Crop. Ferramenta de backup que pode destruir a única cópia de um banco de conversas não é ferramenta de backup.

## O Motor

O cliente SMB2/SMB3 é meu, e ele faz pipelining: tamanhos dinâmicos de I/O e LargeMTU (64 KB para arquivos pequenos, 256 KB para fotos e documentos, 1 MB para vídeos médios, 4 MB para bancos `.crypt15` enormes e vídeos 4K), escritas multi-credit concorrentes e SHA-256 calculado numa única passada durante o upload, em vez de uma passada separada de hash antes. Há workers paralelos opcionais para muitos arquivos pequenos.

O lado S3 é sem SDK: uma implementação nativa de AWS Signature V4 que funciona com MinIO, Garage, Cloudflare R2, Backblaze B2 e AWS S3. Sem SDK gigante, sem depender de artefatos Android de fornecedor - só o algoritmo de assinatura e HTTP.

O layout de destino é deliberadamente entediante e organizado por data:

```
smb://{host}:{port}/{share}/{base_path}/{device_name}/{source}/{YYYY}/{MM}/{filename}
```

Fotos da câmera caem em `camera/2025/04/`, vídeos enviados de WhatsApp em `whatsapp/sent/videos/2025/04/`, pastas customizadas em `custom/dji-media/2025/04/`. É o layout que eu teria montado à mão - e esse é exatamente o ponto.

## Deltas do WhatsApp: Exportar Só o Que É Novo

Fazer backup do banco do WhatsApp do jeito ingênuo significa copiar um `.crypt15` de centenas de megabytes toda vez. O UBack descriptografa o backup no aparelho (AES-256-GCM + zlib) e exporta só as linhas mais novas que um watermark (`_id > watermark`) para um delta SQLite `.db` autossuficiente, incluindo o contexto referenciado de `chat`, `jid` e `message_media`, para que o delta possa ser mesclado depois sem lacunas.

A auditoria de arquivos reais revelou os detalhes que quebram implementações ingênuas: o WhatsApp também grava pequenos sidecars `msgstore-increment-*.crypt15` ao lado do banco completo. Excluir os sidecars, escolher o backup completo mais novo pela data de modificação, limpar o banco temporário descriptografado num `finally` e confirmar o watermark só depois da verificação SHA-256 é o que garante uma cadeia contígua e sem buracos.

O Telegram ganhou o mesmo tratamento via TDLib, com deltas de conversa retomáveis. E tudo compartilha um estado remoto portátil (`{basePath}/{device}/.uback/state.json`): watermarks, totais acumulados e histórico recente. Reinstalar o app ou trocar de celular não recomeça o preenchimento do zero.

## Os Bugs que Ensinaram Algo

- **TDLib sob R8.** Builds de release quebravam com `Can't find class org.drinkless.tdlib.TdApi` porque o minificador renomeava as classes usadas por reflexão. A correção é uma regra ProGuard explícita - e a lição é que "funciona no debug" não significa nada para uma build de release.
- **Preenchimento do Telegram travado.** Canais de alto volume eram reescaneados sem avançar. A correção foi um watermark de dois cursores (um para a cabeça ao vivo, outro para o histórico para trás), conversas privadas primeiro e limites de tempo/mensagens por execução.
- **EOF no SMB2 do Impacket.** Sincronizar o arquivo de estado batia em erros de desserialização ao ler além do EOF em alguns servidores. Um `readSmallFileBytes` limitado por offset mais um `writeSmallFileVerified` atômico (`.uback.tmp` → lê de volta → renomeia) fizeram a sincronização funcionar em Samba, Windows SMB, Impacket e S3.
- **109 MB de APK.** Empacotamento JNI legado e builds por ABI `arm64-v8a` reduziram o APK de release para **18,8 MB**, assinado e verificado com `apksigner` v1+v2+v3.

## Barreiras de Qualidade

Toda mudança passa por `flutter analyze`, cobertura mínima de 80% de linhas Dart, testes E2E em emulador Android headless contra servidores SMB2 e S3 locais de verdade (verificando hashes, estado remoto, mesclagem dos deltas do WhatsApp e os invariantes de segurança do Crop), Gitleaks e captura automatizada de screenshots claro/escuro.

É a parte de que mais me orgulho: os testes rodam contra servidores reais, não mocks. App de backup que só passa com dublês não provou nada.

## O Que Eu Aprendi

- **A verificação é o recurso.** Todo o resto - UI, velocidade, fontes - é conforto em volta da única promessa que importa.
- **As operações perigosas são as que parecem prontas.** Exclusão é transação, então precisa de portão, não de checkbox.
- **Arquivos reais são mais bagunçados que a especificação.** Os sidecars `.crypt15`, as manhas dos servidores SMB, as classes de reflexão do TDLib - tudo isso só aparece em campo.

O app está na [página do projeto](projects-uback-pt.html), e o arquivo do WhatsApp que ele alimenta termina no [mymessages](posts-mymessages-ingestao-quase-instantanea.html), onde os deltas viram busca.

## Páginas Relacionadas

- Projeto: [UBack](projects-uback-pt.html)
- O cofre que lê esses backups: [Ingestão Quase Instantânea: WhatsApp e Telegram num Único Cofre](posts-mymessages-ingestao-quase-instantanea.html)
- O homelab que os recebe: [Do DragonBoard ao Moto G8 Power](posts-homelab-do-dragonboard-ao-motog8power.html)
- [Meu currículo](resume-pt.html)
