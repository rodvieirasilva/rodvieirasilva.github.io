---
language: pt
stream: posts
title: "Como Troquei o Streaming Pago na Alexa por um Servidor Rust de 11 MB no Meu Homelab"
slug: alexa-musica-youtube-homelab-rust
date: 2026-12-25
translates: posts-alexa-youtube-music-homelab-rust
extra:
  image: static/posts/covers/posts-alexa-musica-youtube-homelab-rust.png
  mermaid: true
tags: rust, alexa, homelab, self-hosting, youtube, tailscale, dns, mcp
description: Como construí uma Alexa Custom Skill em Rust com custo zero de nuvem e sem assinatura para tocar qualquer coisa do YouTube no Wi-Fi local - com split-horizon DNS, 11,4 MB de memória e várias lições testadas no Echo de verdade.
---

Eu falei *"Alexa, som"*, esperei meio segundo pelo *"Qual música?"*, respondi *"Garota de Ipanema"* e três segundos depois o Tom Jobim estava enchendo a sala — sem assinatura do Spotify, sem anúncios, sem conta na AWS Lambda e sem um único byte de áudio atravessando túnel externo.

Depois de horas tocando música de verdade no Echo, rodei `ps` no meu notebook ASUS. O servidor inteiro em Rust que valida a assinatura da Alexa, resolve áudio no YouTube, faz streaming com HTTP Range, guarda playlists no SQLite e ainda serve API REST e MCP estava parado em **`11,4 MB` de RSS** e `14` descritores de arquivo abertos.

Foi assim que nasceu o [rj-home-skill](projects-rj-home-skill-pt.html) ([`v0.1.0`](https://github.com/rodvieirasilva/rj-home-skill/releases/tag/v0.1.0)).

## De onde isso veio

Todas as peças do homelab que eu vinha montando nas últimas semanas de repente se encaixaram.

Primeiro, tirei o cérebro sempre ligado da rede de um DragonBoard e levei para um celular rooteado em [Do DragonBoard ao Moto G8 Power](posts-homelab-do-dragonboard-ao-motog8power.html) ([setup-motog8power](projects-homelab-motog8power-pt.html)), que já rodava [AdGuard Home](https://adguard.com/en/adguard-home/overview.html) para DNS/DHCP da rede local e [Caddy](https://caddyserver.com/) como proxy reverso. Depois coloquei [Tailscale rodando no celular](posts-homelab-acesso-remoto-tailscale.html). Do lado da estação de trabalho, o notebook ASUS rodava Omarchy Linux provisionado pelo [setup-asus](projects-setup-asus-pt.html) ([notas do Omarchy 4.6](posts-omarchy-4-6-personalizando-cada-tela.html)), supervisionado pelo `process-compose` e acompanhado numa única aba pelo [process-compose-webui](projects-process-compose-webui-pt.html).

Enquanto isso, a Amazon Echo na sala insistia em pedir mais um plano pago de streaming só para tocar uma música específica — e mesmo os planos pagos não têm metade do que a gente realmente gosta de ouvir: shows completos ao vivo, sessões acústicas raras, remixes, covers brasileiros e playlists garimpadas no YouTube.

Caiu a ficha: eu já tinha em casa toda a infraestrutura necessária para criar uma Alexa Custom Skill pessoal capaz de tocar *qualquer coisa* do YouTube — por **R$ 0 por mês**.

## A pilha 100% gratuita (sem nem precisar de conta na AWS)

Quase todo tutorial de Alexa começa com "crie uma conta na AWS, suba uma Lambda, conecte no API Gateway e fique de olho no free tier". Você não precisa de nada disso.

A Amazon permite que uma conta gratuita de desenvolvedor aponte uma Custom Skill para o **seu próprio endpoint HTTPS**, desde que ele tenha um certificado assinado por uma autoridade certificadora pública válida e valide criptograficamente as requisições da Amazon. Esta é a lista completa da pilha, toda a custo zero:

| Camada | Componente | Custo | Papel |
| :--- | :--- | :--- | :--- |
| **Voz e Skill** | Conta gratuita Amazon Developer + [`ask-cli`](https://developer.amazon.com/en-US/docs/alexa/smapi/quick-start-alexa-skills-kit-command-line-interface.html) | R$ 0 | Faz deploy do manifesto e modelos `en-US`/`pt-BR` direto do git via SMAPI |
| **Webhook público** | [Tailscale Funnel](https://tailscale.com/kb/1223/funnel) (plano Personal) | R$ 0 | Expõe apenas `/alexa/<random-guid>` para os webhooks JSON de ~2–4 KB da Amazon |
| **TLS e Proxy** | [Caddy](https://caddyserver.com/) no [`motog8power`](projects-homelab-motog8power-pt.html) | R$ 0 | Certificados Let's Encrypt com renovação automática + proxy reverso para o `asus` |
| **Split DNS** | [AdGuard Home](https://adguard.com/en/adguard-home/overview.html) no [`motog8power`](projects-homelab-motog8power-pt.html) | R$ 0 | Resolve `<host>.ts.net` para o IP local do celular na rede Wi-Fi |
| **Skill e Streamer** | [rj-home-skill](projects-rj-home-skill-pt.html) + [`yt-dlp`](https://github.com/yt-dlp/yt-dlp) + `ffmpeg` no [`asus`](projects-setup-asus-pt.html) | R$ 0 | Servidor Rust/Axum, fila e playlists no SQLite, proxy de áudio M4A/AAC |

Até o deploy da Skill na Amazon é automatizado por código. Em vez de clicar em dez abas no Alexa Developer Console, o script `scripts/deploy-alexa-skill.sh` renderiza o manifesto em `.build/` usando o `.env` (sem nunca versionar o GUID privado do Funnel no git), cria ou atualiza a skill pela SMAPI, compila os modelos de voz em `en-US` e `pt-BR`, habilita em modo de desenvolvimento nos meus Echos e reinicia o serviço `rj-home-skill.service`.

## O truque de split-horizon DNS: zero bytes de áudio no Tailscale Funnel

Antes de escrever a primeira linha de Rust, uma restrição de rede me preocupava bastante.

A diretiva [AudioPlayer](https://developer.amazon.com/en-US/docs/alexa/custom-skills/audioplayer-interface-reference.html) da Alexa exige uma **URL HTTPS com certificado TLS público confiável** (o firmware do Echo rejeita CAs internas autoassinadas). Se eu entregasse ao Echo uma URL `https://<host>.ts.net/alexa/stream/<token>` e deixasse o nome resolver no DNS público, cada megabyte de música sairia de casa, daria a volta pelos servidores de relay do Tailscale Funnel e voltaria para a minha própria sala. Isso desperdiça latência e arrisca bater nos limites de banda do Funnel numa tarde ouvindo música.

A solução já estava rodando no celular do homelab: **split-horizon DNS** no AdGuard Home.

```mermaid
flowchart LR
  AC["Nuvem Alexa"] -->|"JSON ~3 KB"| TF["Tailscale Funnel"]
  TF -->|"POST /alexa"| MG["motog8power<br/>Caddy + Let's Encrypt"]
  EC["Echo (Wi-Fi local)"] -->|"Reescrita DNS"| MG
  EC -->|"GET /alexa/stream (LAN)"| MG
  MG -->|"reverse_proxy"| AS["asus :8787<br/>rj-home-server (11 MB)"]
```

Os dois caminhos se separam sozinhos, sem nenhum truque no Echo:

1. **Plano de controle (Internet → Funnel):** A nuvem da Amazon resolve `<host>.ts.net` publicamente, entra pelo Tailscale Funnel num caminho com GUID aleatório secreto e envia o webhook JSON de ~2–4 KB (`POST /alexa`). O Funnel encaminha *somente* essa rota — nada mais fica exposto à internet.
2. **Plano de dados (Echo → Wi-Fi local):** Quando o `rj-home-server` responde com `AudioPlayer.Play` apontando para `https://<host>.ts.net/alexa/stream/<hmac-token>`, o Echo pergunta ao DNS da minha LAN (o AdGuard Home no `motog8power`) quem é `<host>.ts.net`. O AdGuard devolve o IP local do `motog8power`.
3. **TLS válido, 100% de tráfego local:** O Echo conecta direto no Caddy do `motog8power` pelo Wi-Fi de casa, recebe exatamente o mesmo certificado Let's Encrypt válido para `<host>.ts.net` (a verificação TLS passa de primeira) e o Caddy faz proxy do áudio direto do `asus` (`192.0.2.10:8787` como endereço ilustrativo) com `flush_interval -1`.

O resultado: **zero bytes de áudio trafegam pelo Tailscale Funnel**, o TLS continua 100% confiável e renovado automaticamente, e a música começa com latência de rede local.

## Batendo o SLA de 8 segundos da Alexa (e a armadilha do `403` do VEVO)

Montar um gateway local de áudio parece simples até você testar com músicas reais do YouTube num Echo de verdade. Três armadilhas apareceram logo de cara — e cada uma deixou o projeto bem mais sólido.

```mermaid
sequenceDiagram
  participant E as Echo
  participant A as Nuvem Alexa
  participant S as rj-home-server
  participant Y as YouTube / yt-dlp

  E->>A: "Alexa, som" -> "Garota de Ipanema"
  A->>S: POST /alexa (X.509 + RSA)
  S->>Y: ytsearch1 --flat-playlist (~2,2s)
  Y-->>S: video_id + título + artista
  S-->>A: AudioPlayer.Play (URL assinada)
  S->>Y: tokio::spawn prefetch (single-flight)
  E->>S: GET /alexa/stream/<hmac> (Wi-Fi LAN)
  S->>Y: Proxy Range (ou 403 -> yt-dlp -o -)
  Y-->>E: Bytes de áudio M4A/AAC
```

### 1. O abismo dos 8 segundos no webhook

A Amazon impõe um **timeout rígido de 8 segundos** para a resposta da skill. Se você roda uma extração completa do `yt-dlp` de forma síncrona dentro do `POST /alexa` para buscar metadados e já resolver a URL direta do `googlevideo.com`, passa fácil de 6 a 9 segundos — e a Alexa responde educadamente que houve um problema com a resposta da skill.

A solução no commit [`e69c4ce`](https://github.com/rodvieirasilva/rj-home-skill/commit/e69c4ce5530e02b8dfc60c008449cca49b538b71) separou a busca da resolução do stream:

- Durante o `POST /alexa`, `YtDlpProvider::search` roda `ytsearch1 --flat-playlist --dump-single-json`, que termina em **~2,2–2,6 segundos** e já traz `video_id`, título, artista e capa.
- O `MusicModule` gera na hora um token HMAC-SHA256 para `/alexa/stream/<token>`, salva o estado no SQLite, devolve o `AudioPlayer.Play` e dispara um `tokio::spawn` em segundo plano para fazer o **prefetch** da URL real do áudio enquanto a Alexa ainda está falando *"Tocando Garota de Ipanema..."*.
- Quando o Echo abre a conexão um segundo depois, `YtDlpProvider::resolve_stream` aplica **coalescência single-flight** (`Mutex<HashMap<String, Arc<Notify>>>`): se o prefetch ainda está rodando, o handler de stream apenas aguarda o mesmo `yt-dlp` já em voo em vez de disparar outro processo igual.

### 2. A armadilha do `403 Forbidden` em vídeos VEVO

Tudo funcionava lindamente em vídeos independentes — até o nosso teste E2E real pedir *Queen — Bohemian Rhapsody* e, depois, no Echo da sala, a gente pedir música de Natal. Nos dois casos, buscar a URL extraída do `googlevideo.com` diretamente pelo `reqwest` voltou com **`403 Forbidden`**.

Faixas de grandes gravadoras e canais VEVO no YouTube são bem mais chatas com cabeçalhos HTTP, sessão e semântica de requisições. Repassar a URL nua para um cliente HTTP não bastava.

Resolvemos em duas camadas dentro de `routes/alexa.rs`:

1. Repassar todos os `http_headers` que o próprio `yt-dlp` informa no JSON ao fazer o proxy do áudio (mantendo o suporte a HTTP `Range` para avançar, pausar e retomar).
2. Se o upstream ainda assim responder `403 Forbidden`, cair automaticamente num **fallback com pipe direto do `yt-dlp -o -`** jogando os bytes no corpo da resposta do Axum (e devolvendo cabeçalhos `200 OK` limpos em sondas `HEAD`).

O Echo nem percebe o tropeço; simplesmente toca *Bohemian Rhapsody* e as músicas de Natal sem engasgar.

### 3. Manias do NLU da Alexa pegas com `ask smapi simulate-skill`

Testar reconhecimento de voz gritando para a caixinha na sala cansa rápido. Usar `ask smapi simulate-skill` (encapsulado em `scripts/simulate-alexa-skill.sh`) revelou três detalhes chatos do NLU da Alexa antes de virarem irritação no dia a dia:

- **O nome de invocação pesa mais do que parece:** Nomes de uma palavra (`romeu`) ou com palavras de ligação (`meu romeu` / `my romeu`) quebravam o roteamento direto, jogando o comando para o Amazon Music em vez da minha skill. Trocar para nomes limpos de duas palavras (`casa romeu` em `pt-BR` e `romeu home` em `en-US`) resolveu o roteamento de primeira.
- **Falar só o nome da música no segundo turno exige Dialog Model:** Eu queria um atalho em que você diz *"Alexa, som"* (via rotina da Alexa abrindo a skill), ela pergunta *"Qual música?"* e você responde *só* *"Garota de Ipanema"* — sem precisar repetir *"tocar"*. Devolver `Dialog.ElicitSlot` pelo Rust sozinho não bastou; a Alexa recusava títulos puros até declararmos explicitamente as seções `dialog` e `prompts` em `skill-package/interactionModels/custom/{en-US,pt-BR}.json`.
- **`AMAZON.SearchQuery` não divide frase com outro slot:** Ao criar `"adicionar {song} na playlist {playlist}"`, o compilador do modelo da Alexa proíbe juntar `AMAZON.SearchQuery` com outro slot no mesmo exemplo de frase. Criar tipos próprios (`SongQuery` e `PlaylistName`) deixou os comandos de playlist com dois parâmetros compilando e roteando certinho.

## Por que isso ficou melhor que o Spotify lá em casa

Com o encanamento pronto, o uso diário ficou melhor do que qualquer serviço de streaming pago que já conectei na Alexa:

- **O catálogo é o YouTube inteiro:** Versões de estúdio, acústicos MTV, shows completos de 2 horas, covers obscuros de MPB, remixes e lives — tudo sem propaganda.
- **Voz sem atrito:** Dá para usar a rotina curta (`"Alexa, som"` → `"Qual música?"` → `"Evidências"`) ou comandos diretos bem naturais em português (`toca`, `tocar`, `ouvir`, `bota`, `põe`, `solta`, `manda`). Depois que a música começa, os controles nativos do Echo (`"Alexa, pausa"`, `"continua"`, `"próxima"`, `"anterior"`, `"ativar repetição"`, `"modo aleatório"`) funcionam direto sem chamar a skill de novo.
- **Playlists nomeadas em ordem ou aleatórias:** Posso salvar a faixa que está tocando por voz (`"adicionar essa música na playlist Friday"`), montar listas pelo terminal e ligar uma rotina de sexta-feira na Alexa para tocar a nossa playlist `"Friday"` — começando por *The Cure — Friday I'm In Love* — em sequência ou embaralhada.
- **Todas as interfaces do homelab incluídas:** Além da voz, a CLI `rj-home` controla tudo pelo terminal (`--json`, `--dry-run`, autocompletar), a API privada `/api/v1/*` expõe OpenAPI 3.1 + Swagger UI + `/llms.txt`, e o `/mcp` (junto com `rj-home mcp` via stdio) deixa meus agentes de IA colocarem músicas na fila ou gerenciarem playlists direto.

```bash
# Buscar no YouTube e validar a resolução do stream M4A
rj-home search "Tom Jobim Garota de Ipanema" --resolve-stream

# Montar uma playlist nomeada e tocar em ordem ou aleatória
rj-home playlist add Friday "The Cure Friday I'm in Love"
rj-home playlist play Friday --shuffle
```

## Absurdamente enxuto em Rust e fechado por padrão

Como construí o repositório seguindo os checklists de backend e CLI do [ai-utils](projects-ai-utils-pt.html) ([artigo sobre os checklists](posts-ai-utils-checklists-de-engenharia.html)), a base de segurança e engenharia já nasceu pronta:

- **Consumo mínimo:** O workspace se divide em `rj-home-core`, `rj-home-server` e `rj-home-cli` com `#![forbid(unsafe_code)]`, `opt-level = "s"`, LTO e `strip = true`. Os binários finais têm **`5,1 MB`** (`rj-home-server`) e **`3,5 MB`** (`rj-home`), mantendo **`11,4 MB` de RSS** e `14` descritores de arquivo abertos no `asus`.
- **Verificação fail-closed da Alexa:** `ALEXA_VERIFY_REQUESTS` vem ativado por padrão (`true`) e rejeita toda chamada em `/alexa` enquanto `ALEXA_SKILL_ID` não estiver configurado. Cada webhook valida host/caminho de `SignatureCertChainUrl` (`s3.amazonaws.com/echo.api/`), verifica toda a cadeia X.509 com `rustls-webpki`, confere o SAN `echo-api.amazon.com`, valida a assinatura RSA-SHA256/SHA1 do corpo bruto, aplica a janela anti-replay de `±150s` e confere o `applicationId`.
- **Isolamento estrito entre público e privado:** Só `POST /alexa` e `GET|HEAD /alexa/stream/{token}` (protegido por tokens HMAC-SHA256 de 6 horas) vivem sob `/alexa*`. Todas as rotas operacionais e privadas (`/api/v1/*`, `/mcp`, `/metrics`, `/healthz`, `/readyz`, `/docs`, `/llms.txt`) ficam estritamente fora do caminho do Funnel. Os subprocessos (`yt-dlp`, `ffmpeg`) recebem vetores de argumentos via `tokio::process::Command` — nunca uma string interpolada em shell.
- **Testado como serviço de produção:** Os testes E2E determinísticos geram cadeias X.509/RSA reais em memória (`rcgen`) para exercitar requisições válidas, corpos adulterados, timestamps expirados, Skill ID errado, streaming por `Range` e ciclos completos do `AudioPlayer` — somados a testes E2E reais no YouTube (`mise run test:live`), `81,4%` de cobertura de linhas, `jscpd` (`1,73%`), `cargo-audit` e `gitleaks`.

## O que aprendi

- **Split-horizon DNS transforma uma exigência de TLS público num caminho local de zero banda externa.** Você não precisa escolher entre certificado Let's Encrypt público válido e streaming pela rede de casa — uma regra no AdGuard Home entrega os dois.
- **Simule o NLU antes de brigar com o código.** O `ask smapi simulate-skill` descobriu em segundos o que levaria uma hora falando com a caixa de som na sala.
- **Desacople a latência do webhook da extração de mídia.** Responder o `AudioPlayer.Play` depois de uma busca rápida de metadados e coalescer o prefetch em segundo plano vence o relógio de 8 segundos da Alexa sem deixar a música lenta para começar.
- **Nunca assuma que uma URL direta de mídia vai continuar retornando 200 OK.** Ter um fallback automático `403 -> yt-dlp -o -` transformou um protótipo frágil em algo que a casa inteira usa sem dor de cabeça.

## O que vem depois

Desenhei o `rj-home-core` em torno de um registro de módulos (`SkillModule`) justamente porque música é só o **Marco 1**. Como o webhook da Alexa, o verificador X.509, os templates de fala bilíngues, o estado em SQLite e toda a rede do homelab já estão de pé no `asus`, adicionar novos comandos de voz — checar a saúde do homelab, disparar automações ou integrar TV e mensageria — agora é só registrar outro módulo no mesmo binário de `11 MB`.

A página do projeto está em [rj-home-skill](projects-rj-home-skill-pt.html), e o código completo com os scripts de deploy está no GitHub em [rodvieirasilva/rj-home-skill](https://github.com/rodvieirasilva/rj-home-skill) ([`v0.1.0`](https://github.com/rodvieirasilva/rj-home-skill/releases/tag/v0.1.0)).
