---
language: pt
stream: posts
title: "Um Fone Para Dois Notebooks: Como Uso o SoundThis com o lan-mouse Todo Dia"
slug: soundthis-streaming-de-audio-rust
date: 2026-12-13
translates: posts-soundthis-desktop-audio-streaming
extra:
  image: static/posts/covers/posts-soundthis-streaming-de-audio-rust.png
  mermaid: true
tags: rust, linux, pipewire, websockets, gtk4, omarchy, audio, lan-mouse
description: Como combino o SoundThis — um único binário Rust que transmite o áudio do desktop Omarchy para qualquer navegador com ~30–50ms de latência — com o lan-mouse todo dia para controlar minha mesa com dois notebooks usando um só teclado, mouse e fone.
---

Dois notebooks ficam abertos na minha mesa todos os dias. Com o [`lan-mouse`](https://github.com/feschber/lan-mouse), um único teclado e um único mouse já deslizam entre as duas telas como se fossem uma máquina só — até o outro notebook tocar um vídeo, entrar numa reunião ou disparar uma notificação, e eu ficar preso trocando de fone ou brigando com pareamento Bluetooth.

Esse atrito diário é o motivo pelo qual uso o **[SoundThis](projects-soundthis-pt.html)** todos os dias: um único binário Rust de ~6,2 MB para [Omarchy Linux](posts-omarchy-4-6-personalizando-cada-tela.html) que captura a saída de áudio do PipeWire/PulseAudio e transmite PCM estéreo bruto em 48 kHz para qualquer aba de navegador na rede local com ~30–50 ms de latência. Uma aba fixa aberta no notebook principal, o `lan-mouse` fazendo a ponte de teclado e mouse, e os dois notebooks passam a funcionar como uma estação de trabalho unificada — sem cabo extra, sem ficar trocando de fone e sem instalar nenhum app cliente. O código está em [rodvieirasilva/soundthis](https://github.com/rodvieirasilva/soundthis).

## De onde veio a necessidade: a metade que faltava na mesa com dois notebooks

Meu ASUS K501UX de uso diário roda Omarchy Linux provisionado pelo [setup-asus](projects-setup-asus-pt.html) ([notas do Omarchy 4.6](posts-omarchy-4-6-personalizando-cada-tela.html)), onde o `lan-mouse` entra em ação sob demanda via Wayland layer-shell. Encostar o cursor na borda da tela e continuar digitando direto no notebook ao lado parece mágica — até a hora em que você precisa ouvir as duas máquinas ao mesmo tempo.

```mermaid
flowchart LR
  subgraph L2["Notebook Secundário"]
    K2["Teclado e Mouse"]
    A2["Monitor PipeWire<br/>SoundThis :9697"]
  end
  subgraph L1["Notebook Principal"]
    K1["Um Teclado<br/>e Um Mouse"]
    B1["Aba Fixa no Navegador<br/>Web Audio API"]
    HP["Um Único Fone"]
  end
  K1 -->|"lan-mouse (UDP)"| K2
  A2 -->|"PCM 48 kHz (WS ~40ms)"| B1
  B1 --> HP
```

Antes de escrever uma linha de código, fui procurar o que já existia. Toda solução cobrava um preço que eu não queria pagar:

| Solução | Host | Requisito no cliente | RAM do servidor | Latência típica | Licença |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **[SoundThis](projects-soundthis-pt.html)** | Omarchy / Linux (`x86_64` e `aarch64`) | Qualquer aba de navegador | ~7 MB | ~30–50 ms | MIT |
| [SoundIt](https://soundit.app/) | Apenas Windows | Navegador | ~50–80 MB | ~50–100 ms | Proprietário |
| [AudioRelay](https://audiorelay.net/) | Linux / Windows / macOS | App dedicado em cada cliente | ~80–120 MB | ~40–80 ms | Freemium |
| Snapcast / RTP multicast | Linux | Daemon cliente dedicado | ~15–30 MB | ~200–1000 ms | GPL / OSS |

O [SoundIt](https://soundit.app/) acertou em cheio na ideia de usar o navegador como receptor, mas é fechado e só roda no Windows. O [AudioRelay](https://audiorelay.net/) obriga a instalar um app ou APK em cada máquina/celular que vai ouvir e consome 80–120 MB de RAM. Snapcast e RTP multicast são ótimos para caixas de som sincronizadas pela casa, mas não para assistir a um vídeo ao lado com áudio sem atraso perceptível.

Todas as máquinas da minha mesa — notebook Linux, notebook de trabalho, celular, tablet — já tinham o melhor cliente de áudio sem instalação que existe: um navegador com Web Audio API.

## De um protótipo Python de 519 linhas a um único binário Rust no mesmo dia

O SoundThis não nasceu em Rust. O primeiro commit, em 8 de novembro ([`ee55e35`](https://github.com/rodvieirasilva/soundthis/commit/ee55e3594660c36e0a925f8c30bef0ea19b9696f)), foi um `server.py` em Python 3 puro de 519 linhas montando quadros WebSocket RFC 6455 na mão a partir do `parec`, costurado com um wrapper shell de 175 linhas, um `web/index.html` de 636 linhas e um widget `Panel.qml` para a barra do Omarchy.

Funcionou na mesma tarde — e deixou na cara o quanto distribuir script Python, HTML solto e wrapper shell ficaria feio para uma ferramenta que eu queria abrir em milissegundos toda manhã. Ainda no mesmo dia, o commit [`0096c2e`](https://github.com/rodvieirasilva/soundthis/commit/0096c2e35d3ce708ba2d2e29c92dc344647bffec) reescreveu tudo como **um único binário Rust autossuficiente** (`Axum` + `Tokio`) com cliente web `Vite` + TypeScript empacotado em um só HTML (`vite-plugin-singlefile`) e embutido em tempo de compilação via `include_str!`.

Logo na sequência entraram configuração em TOML (`~/.config/soundthis/config.toml`), geração automática de certificados TLS autoassinados com `rcgen` e `rustls` (para o navegador liberar APIs de áudio mesmo em origens restritas via HTTPS), regras de CORS e meta mínima de `80%` de cobertura de testes tanto em Rust quanto em TypeScript ([`2c91d85`](https://github.com/rodvieirasilva/soundthis/commit/2c91d854078a0950b761279fa6f1ca14368688d2)).

No notebook que transmite, a ferramenta praticamente desaparece:
- **Tamanho do binário:** ~6,2 MB com a interface nativa GTK4 (~2,8 MB sem GUI).
- **Inicialização:** abaixo de 3 ms.
- **Em execução:** ~7 MB de RSS e `< 0,5%` de CPU com transmissão ativa.

## Latência, o bug do pause e a recuperação do PipeWire

Chegar a ~30–50 ms de áudio do desktop até o navegador tem muito pouco a ver com codecs sofisticados e tudo a ver com manter o pipeline curto e jamais acumular pacotes velhos.

No host Linux, o `ParecAudioSource` inicia o `parec` no `@DEFAULT_MONITOR@` em PCM estéreo 48 kHz de 16 bits (`s16le`) com `--latency-msec=20`, lendo blocos de 20 ms (`960` quadros estéreo = `3.840` bytes) para um canal `tokio::sync::broadcast`. Clientes que atrasam simplesmente pulam os quadros perdidos em vez de formar fila. No notebook receptor, o `AudioStreamPlayer` abre o `AudioContext` com `latencyHint: "interactive"` e agenda cada bloco em `nextPlayTime`, puxando o relógio de volta para `currentTime + 0.04` se o desvio passar de `200 ms`.

Usar isso todo dia entre dois notebooks logo denunciou dois problemas reais:

1. **Áudio atrasado ao despausar.** Quando eu pausava a aba durante uma ligação no notebook principal e voltava dez minutos depois, as primeiras versões continuavam enviando ou enfileirando quadros e cuspiam áudio velho antes de sincronizar. O commit [`9ddd25d`](https://github.com/rodvieirasilva/soundthis/commit/9ddd25dbe63896d3fcfa55139a092f63a168e850) acertou o protocolo: o navegador passa a conectar pausado (`?listen=0`), envia eventos JSON explícitos de `play`/`pause` pelo WebSocket e o servidor descarta os blocos no ar enquanto aquele ouvinte estiver pausado. Ao retomar, o som volta no milissegundo exato do ao vivo.
2. **Reinício do PipeWire e falhas silenciosas do `parec`.** Se o PipeWire reiniciasse depois de suspender o notebook ou ao trocar de saída de áudio no meio do dia, a captura precisava se recuperar sozinha sem me obrigar a reiniciar o serviço. O commit [`d332acf`](https://github.com/rodvieirasilva/soundthis/commit/d332acf71fb8f15b4e1a784b9dd20e8b3d5d3422) adicionou recuperação automática de captura e ordenação `systemd` com o PipeWire, e [`efbb965`](https://github.com/rodvieirasilva/soundthis/commit/efbb965a89818c310e80bd7202955098300808fd) encaminhou o `stderr` do `parec` para um logger assíncrono em nível `debug` para nenhum erro morrer em silêncio.

## O desvio pelo Qt Quick, a virada para GTK4 e o tema ao vivo em 0 ms

Assim como eu faria dias depois no [PhoneCam](posts-phonecam-webcam-virtual-rust.html) ([página do projeto](projects-phonecam-pt.html)), dei uma volta rápida pelo Qt Quick antes de acertar a interface desktop.

Em 14 de novembro, embuti uma janela Qt Quick de 453 linhas (`ui/Main.qml`) no binário ([`9f5ff27`](https://github.com/rodvieirasilva/soundthis/commit/9f5ff27e1310296d14e5aebd306b1107bc4c9960)). Horas depois, arranquei tudo e reescrevi a janela em **GTK4 / Libadwaita** compilado ([`81cf8dc`](https://github.com/rodvieirasilva/soundthis/commit/81cf8dcce4d745eef7738e3fd82b145279dc6d5a)) — inspirado diretamente na arquitetura Rust + GTK4 do próprio [`lan-mouse`](https://github.com/feschber/lan-mouse). Zero subprocessos de runtime QML, foco de instância única nativo via `GApplication`, QR code ao vivo para abrir no celular (`http://192.0.2.10:9697`), contagem de ouvintes conectados e a opção `keep_streaming`, que entrega a transmissão sem cortes para o widget da barra do Omarchy ao fechar a janela.

E aí veio o recurso que faz o SoundThis parecer parte do sistema operacional em vez de um utilitário solto: **sincronização de tema em tempo real sem polling**.

```mermaid
flowchart LR
  PW["Monitor PipeWire<br/>parec (PCM 20ms)"] --> WS["Servidor Axum<br/>/ws + /api/v1/*"]
  TH["colors.toml<br/>inotify + theme-set"] --> WS
  WS -->|"PCM Binário + JSON Tema"| WEB["Aba no Navegador<br/>(Outro Notebook / Celular)"]
  WS -->|"Paleta ao Vivo"| GTK["App GTK4 e<br/>Widget da Barra"]
```

Monitorando `~/.local/state/omarchy/current/theme/colors.toml` via `inotify` ([`9c27319`](https://github.com/rodvieirasilva/soundthis/commit/9c27319d05220d9b244d75a28283484877408d22)) junto com o hook `theme-set` do Omarchy, toda troca de tema empurra a paleta nova pelo mesmo WebSocket para todos os navegadores abertos com zero polling HTTP. Quando troco o tema do desktop, a janela GTK4, o widget da barra Quickshell (lado a lado com meu plugin [omarchy-asus-fan](projects-omarchy-asus-fan-pt.html) descrito [neste artigo](posts-plugin-omarchy-barra-asus-fan.html)) e a aba fixa no outro notebook mudam de cor no mesmo instante.

![Sincronização de temas ao vivo no SoundThis ciclando Tokyo Night, Catppuccin Latte, Gruvbox e White no Cliente Web, App Desktop GTK4 e Widget da Barra Omarchy](static/posts/soundthis-desktop-audio-streaming/live-theme-sync.gif)

Esse GIF também não foi gravado na mão — um script automatizado ([`a935f2d`](https://github.com/rodvieirasilva/soundthis/commit/a935f2d9493b0fbbf66d3b144b9b3ae91921908e), entregue na [`v0.5.0`](https://github.com/rodvieirasilva/soundthis/releases/tag/v0.5.0) via [PR #9](https://github.com/rodvieirasilva/soundthis/pull/9)) alterna os temas reais do Omarchy entre paletas escuras e claras, captura as três interfaces e monta a animação de forma reprodutível.

## Empacotamento, pegadinhas da `v0.6.0` e a revisão com `/engineering-guides`

Quando o SoundThis virou parte fixa da minha rotina, eu queria instalá-lo num Omarchy recém-formatado com um único comando.

Escrevi um `PKGBUILD` real de Arch Linux ([`8d67873`](https://github.com/rodvieirasilva/soundthis/commit/8d67873d05e9e95d5522248c3c35119273369894)), adicionei builds multi-arquitetura (`x86_64` e `aarch64`) no GitHub Releases, testei o ciclo completo de instalação dentro de containers Arch reais sem nenhum mock de `makepkg`/`pacman` e abri o PR oficial de empacotamento em [`omacom/omarchy-pkgs#2637`](https://github.com/omacom/omarchy-pkgs/pull/2637).

A evolução até a [`v0.6.0`](https://github.com/rodvieirasilva/soundthis/releases/tag/v0.6.0) — que trouxe rotas versionadas `/api/v1/*`, OpenAPI 3.1 + Swagger UI embutidos e imagem Docker Alpine sem root ([`33de66f`](https://github.com/rodvieirasilva/soundthis/commit/33de66f33813dbf65b5fde635901aedf5d3344a9)) — rendeu três pegadinhas clássicas:

- **Loop de redirecionamento no wildcard:** Criar redirecionamentos `308 Permanent Redirect` (`/api/{*path}`) para rotas antigas sem versão acabou capturando caminhos inexistentes em `/api/v1/nonexistent` e redirecionando para `/api/v1/v1/...` em vez de responder `404`. Uma checagem explícita do prefixo `v1` dentro do handler resolveu o loop preservando a compatibilidade retroativa ([`efbb965`](https://github.com/rodvieirasilva/soundthis/commit/efbb965a89818c310e80bd7202955098300808fd)).
- **Armadilhas do container Alpine sem root:** Compilar o crate TLS `ring` no Alpine exigiu adicionar `perl` no estágio de build do Rust, e trocar o usuário de execução de `root` para `soundthis` quebrou a autenticação do PulseAudio no `docker-compose.yml` até o mount do cookie mudar de `/root/.config/pulse/cookie:ro` para `/home/soundthis/.config/pulse/cookie:ro`, junto com um `HEALTHCHECK` usando o `wget` nativo contra `/health` ([`6fe94dc`](https://github.com/rodvieirasilva/soundthis/commit/6fe94dc4423fd307ce22d0fbb6c57599a52d87f8)).
- **Varredura de segredos antes de cada push:** Pluguei o `Gitleaks` tanto no `mise run secrets` quanto no GitHub Actions ([`2b47d66`](https://github.com/rodvieirasilva/soundthis/commit/2b47d662e40c9c3caa8260c7b1a6c86255a3e33d)).

Mais recentemente, passei o repositório inteiro pelos checklists de backend, frontend, CLI, app desktop e Bash do [ai-utils](projects-ai-utils-pt.html) ([artigo sobre os checklists](posts-ai-utils-checklists-de-engenharia.html)) e mergeei o **[PR #58](https://github.com/rodvieirasilva/soundthis/pull/58)** com uma rodada completa de robustez:

> **Usar sua própria ferramenta todo dia encontra os atritos de usabilidade; passar checklists estruturados meses depois encontra os bugs de confiabilidade que ainda não deram as caras.**

- **Escrita atômica e configuração conectada de verdade:** Salvar `config.toml` e `shell.json` via arquivo temporário + `fsync` + `rename`, suporte completo a XDG Base Directory, `AudioConfig` ligado direto no `ParecAudioSource`, isolamento de caminhos nos testes e backoff exponencial com teto no `AudioBroadcaster`.
- **Higiene do servidor e observabilidade:** Encerramento gracioso com `SIGTERM`/`SIGINT` em HTTP e HTTPS, `TraceLayer` + cabeçalhos de segurança (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`), endpoints `/healthz`, `/readyz`, `/version` e `/llms.txt`, `max_message_size` e sanitização do nome do cliente no WebSocket, além de SHA do Git e timestamp UTC em tempo de compilação via `build.rs`.
- **Desktop, CLI e acessibilidade WCAG:** Polling em segundo plano sem travar a thread do GTK4, suporte a HTTPS e porta customizada no GTK4 e no QML, identificador reverso de DNS (`io.github.rodvieirasilva.soundthis`), saída `--json` na CLI e overrides por variáveis `SOUNDTHIS_*`, ajustes de WCAG no cliente web (zoom restaurado, landmarks semânticos, `:focus-visible`, `prefers-reduced-motion`, `100dvh`), reconexão WebSocket com backoff e jitter, e todos os 26 avisos de `shellcheck` zerados nos scripts.

## O que eu aprendi

- **Ferramentas pequenas que se combinam vencem monolitos.** O `lan-mouse` cuida do teclado e do mouse na rede local; o SoundThis cuida do áudio do desktop em qualquer aba de navegador. Juntos, eles transformam dois notebooks numa mesa limpa todos os dias sem nenhum dos dois tentar virar uma suíte pesada de acesso remoto.
- **Um binário único muda a frequência com que você realmente usa a ferramenta.** Embutir o player Vite e a janela GTK4 compilada num executável de 6 MB eliminou surpresas depois de atualizações do sistema.
- **Latência mora na disciplina de buffer, não no codec.** Descartar quadros enquanto o cliente está pausado e corrigir o desvio do `AudioContext` fez muito mais diferença prática do que qualquer compressão.
- **Uso diário e checklists pegam classes diferentes de defeitos.** Viver com o SoundThis todo dia revelou o atraso ao despausar e a recuperação do PipeWire; revisá-lo com os checklists do [ai-utils](projects-ai-utils-pt.html) pegou escritas não atômicas, chamadas bloqueantes no GTK4 e 26 riscos de `shellcheck`.

## Próximos passos

Os próximos passos são lançar a `v0.7.0` com a rodada de robustez do [PR #58](https://github.com/rodvieirasilva/soundthis/pull/58), manter o [`omacom/omarchy-pkgs#2637`](https://github.com/omacom/omarchy-pkgs/pull/2637) sincronizado com os novos checksums e seguir deixando a dupla `lan-mouse` + SoundThis trabalhar quieta na minha mesa toda manhã.

## Páginas Relacionadas

- Projeto: [SoundThis](projects-soundthis-pt.html)
- A estação de trabalho onde `lan-mouse` + SoundThis rodam todo dia: [setup-asus](projects-setup-asus-pt.html) · [Personalizando Cada Tela no Omarchy 4.6](posts-omarchy-4-6-personalizando-cada-tela.html)
- O irmão de câmera feito no mesmo padrão Rust + GTK4 + Omarchy: [PhoneCam](projects-phonecam-pt.html) · [Criei uma Webcam Linux Tolerante a Falhas em Rust Para Minha Defesa do MBA Não Cair](posts-phonecam-webcam-virtual-rust.html)
- Os checklists por trás do PR #58: [ai-utils](projects-ai-utils-pt.html) · [Checklists de Engenharia para Agentes de IA](posts-ai-utils-checklists-de-engenharia.html)
- Outro plugin de barra do Omarchy na mesma mesa: [omarchy-asus-fan](projects-omarchy-asus-fan-pt.html) · [Plugin de Controle da Ventoinha no Omarchy](posts-plugin-omarchy-barra-asus-fan.html)
- [Meu currículo](resume-pt.html)
