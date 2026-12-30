---
language: pt
stream: posts
title: "Como enxuguei um Xiaomi Mi Box 4 de 2 GB sem root — e criei um launcher próprio para ele"
slug: mibox4-debloat-tuning-launcher-rj
date: 2026-12-26
translates: posts-mibox4-debloat-tuning-rj-launcher
extra:
  image: static/posts/mibox4-debloat-tuning-rj-launcher/rj-home.png
  mermaid: true
tags: android-tv, mibox4, debloat, adb, bash, homelab, java
description: Como transformei um Xiaomi Mi Box 4 sufocado com 86% do disco ocupado no Android TV 9 em uma caixinha rápida e limpa para a sala — usando apenas ADB sem root, debloat reversível e um launcher próprio em Java.
---

`86%` de uma partição `/data` de `5 GB` já ocupados, `2 GB` de RAM, bootloader travado no Android TV `9` original (`PI.3933`) e quase cem pacotes — dezenas deles serviços da Xiaomi e do Google em segundo plano — brigando por cada megabyte. Cada clique no controle se arrastava e, sem root, todo ajuste precisava ser 100% reversível e automatizado via ADB pelo Wi-Fi.

No fim, `/data` caiu para **`61%`**, o limite de processos em cache baixou para **`4`**, telemetria e anúncios sumiram sem matar o microfone do controle, e a TV passou a abrir no nosso próprio launcher azul-marinho em Java. Tudo isso agora vive no [setup-mibox4](projects-setup-mibox4-pt.html).

## De onde isso veio

A sala era o último canto ainda fora do meu homelab.

O cérebro da rede já rodava num celular rooteado no [setup-motog8power](projects-homelab-motog8power-pt.html) ([Do DragonBoard ao Moto G8 Power](posts-homelab-do-dragonboard-ao-motog8power.html)), cuidando de DNS e DHCP locais com [AdGuard Home](https://adguard.com/en/adguard-home/overview.html) — dando IP fixo e `mibox4.home.arpa` para a TV box. A música da sala rodava no [rj-home-skill](projects-rj-home-skill-pt.html) ([artigo da Alexa com YouTube em Rust](posts-alexa-musica-youtube-homelab-rust.html)), e tudo é compilado e enviado do meu notebook provisionado pelo [setup-asus](projects-setup-asus-pt.html).

Só o Xiaomi Mi Box 4 (`MIBOX4`, codinome `oneday`) continuava recebendo a gente com fileiras de anúncios, apps pré-instalados que nunca abrimos e engasgos de RAM na troca de aplicativos.

```mermaid
flowchart LR
  WS["setup-asus<br/>mise + ADB"] -->|"ADB Wi-Fi :5555"| MB["Mi Box 4 (Android TV 9)<br/>debloat.conf · mibox-launcher<br/>RJ Files · Fotoo"]
  MG["motog8power<br/>AdGuard DNS / DHCP"] <-->|"mibox4.home.arpa"| MB
  GH["GitHub Releases"] -->|"APK SHA-256"| WS
```

Com `persist.adb.tcp.port=5555` ativo no Wi-Fi, nada roda como serviço permanente na caixinha — o notebook comanda tudo:

```bash
adb connect 192.0.2.10:5555   # IP real fica só em device.local.txt (ignorado no git)
mise run status
```

## O desvio do Android `9` contra o Android `12`

O primeiro passo foi reconhecimento ([`6d4de69`](https://github.com/rodvieirasilva/setup-mibox4/commit/6d4de69df5d0399485369566b81525e0874109d3)): levantar hardware e firmware reais antes de alterar qualquer configuração.

Esses cinco minutos me salvaram de aplicar receitas no escuro. Guias populares sem root, como o [`andreytsar/mibox4-tuning`](https://github.com/andreytsar/mibox4-tuning), miram o **Android TV `12`**, enquanto nossa caixinha roda **Android `9` (API 28)**, build `PI.3933`, num chip Amlogic `gxl` (S905) com espaço de usuário 32 bits (`armeabi-v7a`) sobre kernel 64 bits (`4.9.113`).

Vários recursos do Android `12` simplesmente não existem no Pie:

- `device_config` (incluindo `use_compaction`) só chegou na API 29 e precisa ficar protegido por `ro.build.version.sdk >= 29`.
- `cmd activity send-trim-memory` não existe nessa build e precisa ser testado em tempo de execução.
- Pelo lado bom, o Pie não exigiu contorno de binder para `mOverrideMaxCachedProcesses`: `settings put global activity_manager_constants max_cached_processes=4` pegou na hora, derrubando `CUR_MAX_CACHED_PROCESSES` de **`32` → `4`** e processos vazios de **`16` → `2`**.

Portei apenas os ajustes seguros para o Android `9` em `scripts/setup/tune.sh` ([`8588907`](https://github.com/rodvieirasilva/setup-mibox4/commit/858890765d17bbbbd9db4fca75016caa95c2c285)): animações em `0.0`, varredura de Wi-Fi e telemetria desligadas, ZRAM ativo e limpeza de cache quando `/data` aperta. Diferente do projeto original, mantive o protetor de tela **ligado** para o nosso app pago da Play Store, o **Fotoo** (`com.bo.fotoo`), continuar exibindo fotos. Só o `mise run tune` já derrubou `/data` de **`86%` para `61%`**.

## Debloat agressivo e reversível sem perder o microfone

Como `/system` fica intocado sem root, toda mudança via Package Manager em `--user 0` é 100% reversível. Seguindo o formato declarativo do [setup-motog8power](projects-homelab-motog8power-pt.html), o `debloat.conf` define três ações aplicadas por `scripts/setup/tune.sh --debloat`:

- `uninstall` → `pm uninstall --user 0 <pkg>` (reversível via `cmd package install-existing <pkg>`)
- `disable` → `pm disable-user --user 0 <pkg>` (preserva dados; reversível via `pm enable <pkg>`)
- `keep` → `pm enable <pkg>` (lista explícita para dependências essenciais)

Tudo pode ser simulado com `mise run debloat-dry` e desfeito por completo com `mise run revert`:

| Grupo | Ação | Exemplos e observações |
| :--- | :--- | :--- |
| **Essenciais e mídia** | `keep` | `com.stremio.one`, `com.bo.fotoo` (protetor de tela pago), `org.videolan.vlc`, Gboard, WebView, Play Store, GMS, GSF |
| **Microfone do controle** | mantido | `com.google.android.katniss` — fornece `VoiceInputActivity` / `RecognitionService` para a busca por voz |
| **Streaming pré-instalado** | `uninstall` | Netflix, Prime Video, Pluto TV, Globoplay, Belas Artes, YouTube, YouTube Music, Play Filmes, Live Channels |
| **Telemetria Xiaomi / MiTV** | `disable` | `com.miui.tv.analytics`, `tv.alphonso.alphonso_eula`, `com.mitv.tvhome.michannel`, autoinstalls (até o pacote `xioami` com erro de digitação!), `com.xiaomi.mitv.updateservice` |
| **Anúncios do Google TV** | `disable` | `com.google.android.tvrecommendations`, feedback, partnersetup, Play Games, `bugreportsender`, TalkBack |
| **Serviços AOSP inúteis** | `disable` | `camera2`, `printspooler`, `settings.intelligence`, `providers.calendar`, stubs de backup |

A pegadinha que quase nos derrubou foi o **`com.google.android.katniss`**. Quase toda lista pronta de debloat manda desativá-lo, o que mata silenciosamente o botão de voz do controle Bluetooth. Em [`15e092a`](https://github.com/rodvieirasilva/setup-mibox4/commit/15e092a5fe27f2d945d91530c80d57a9fa904e15), desativei avisos de OTA, TalkBack e `bugreportsender`, deixando `katniss` comentado com aviso. Da mesma forma, `--disable-stock-launcher` não encosta em `com.mitv.tvhome.atv` nem em `com.google.android.tvlauncher` sem confirmar antes um launcher alternativo habilitado.

## Abandonando o `ltvLauncher` e fazendo fork do `mibox-launcher`

Com o sistema leve, a tela inicial original continuava parecendo um outdoor. Testei o `ltvLauncher` primeiro, briguei dez minutos com o layout e as cores de destaque e concluí que queria algo limpo e com a nossa cara — **"sem nada rosa em lugar nenhum, só azul."**

Removi o `ltvLauncher` e fiz o fork [`rodvieirasilva/mibox-launcher`](https://github.com/rodvieirasilva/mibox-launcher) a partir do [`YASSEROVIC/mibox-launcher`](https://github.com/YASSEROVIC/mibox-launcher): Java puro com Android Views, zero frameworks pesados, feito para voar com pouca RAM.

Em poucos commits ele virou o nosso **RJ Launcher**:

- **Tema azul-marinho (`#080F21` / `#7AA2F7` / `#7DCFFF`):** [`e276b3c`](https://github.com/rodvieirasilva/mibox-launcher/commit/e276b3c3a517b31bf5cf87c9f2c680ba875aca7d) trouxe o fundo azul profundo e a `RjSplash` desenhada em `Canvas` com coração azul pulsando, anéis de bolha e corações subindo (combinando depois com corações sutis e marca-d'água `R ♥ J` no `RibbonBackdrop`).
- **Atalhos pessoais:** [`e5d35ff`](https://github.com/rodvieirasilva/mibox-launcher/commit/e5d35ff441031742fb5a61d1aaaf304e4b39d978) e [`a1e9e40`](https://github.com/rodvieirasilva/mibox-launcher/commit/a1e9e401734db691f13e922e70f24cfbfbcfb432) ajustaram o tamanho do coração e fixaram só os três apps que usamos toda noite — **Stremio**, **SmartTube** e **[Tiviate](https://github.com/Amitk2108/tiviate)** — além de um ícone `RJ Splash` em Todos os apps.
- **Splash de 10 segundos e ergonomia no D-pad:** [`fe00313`](https://github.com/rodvieirasilva/mibox-launcher/commit/fe00313675bc1c3f19516d809e0758cb65dbf42e) definiu 10 segundos na splash `R ♥ J` dispensáveis com qualquer tecla; [`aae4aba`](https://github.com/rodvieirasilva/mibox-launcher/commit/aae4aba25075d315f860210c9ee243475df1e5ad) ligou **CIMA** no ícone Home direto às Configurações; e [`ae842d7`](https://github.com/rodvieirasilva/mibox-launcher/commit/ae842d7afcd4930605ec84522fce6f74e3b0fe79) manteve o launcher visível atrás das Configurações com build release enxuto via R8 (atualizado no [setup-mibox4](projects-setup-mibox4-pt.html) em [`7ac1d30`](https://github.com/rodvieirasilva/setup-mibox4/commit/7ac1d308303c97fbc428aae0efd646f82796ec16)).

![Tela inicial do RJ Launcher com fundo azul-marinho e Stremio, SmartTube e Tiviate fixados](/static/posts/mibox4-debloat-tuning-rj-launcher/rj-home.png)

![Grade de todos os apps no RJ Launcher no Mi Box 4](/static/posts/mibox4-debloat-tuning-rj-launcher/rj-apps.png)

![Tela de splash animada R ♥ J em azul no RJ Launcher](/static/posts/mibox4-debloat-tuning-rj-launcher/rj-splash.png)

## O seletor de arquivos ausente e a disciplina em Bash

Faltava uma última surpresa do Android TV `9`: o sistema vem sem `DocumentsUI`, fazendo qualquer seletor de pastas falhar. Isso originou um app próprio, o [RJ Files](projects-rj-files-pt.html) ([leia a história completa do RJ Files](posts-rj-files-seletor-pastas-android-tv.html)). Em vez de carregar uma árvore Gradle inteira como submódulo dentro do [setup-mibox4](projects-setup-mibox4-pt.html), [`eefdf8d`](https://github.com/rodvieirasilva/setup-mibox4/commit/eefdf8d2c56bc4b2fb9847ef1761a1ed30c132b8) trocou tudo pelo `scripts/setup/rj-files.sh` (`mise run rj-files`): ele baixa o APK [`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0) e o `SHA256SUMS.txt` do GitHub Releases para `.build/rj-files/`, valida o SHA-256 localmente, instala via ADB e concede permissões de armazenamento.

Também apliquei os checklists de Bash e higiene de build do [ai-utils](projects-ai-utils-pt.html) ([artigo sobre os checklists de engenharia](posts-ai-utils-checklists-de-engenharia.html)) em todos os scripts ([`34c29d2`](https://github.com/rodvieirasilva/setup-mibox4/commit/34c29d244f42ea0e20bb820eee24bbfbb1369905), [`b61c634`](https://github.com/rodvieirasilva/setup-mibox4/commit/b61c634c7749305ba24ebf98e1c09eb0a29d791e)): `set -euo pipefail`, caminhos via `BASH_SOURCE[0]`, isolamento em `.build/` e o comando único `mise run check` (`bash -n`, `shellcheck -S warning`, `shfmt -d -i 2 -ci` e `gitleaks`) rodando no GitHub Actions.

## O que aprendi

1. **Inspecione o firmware antes de seguir qualquer guia.** Checar `ro.build.version.sdk` primeiro transformou premissas do Android `12` em verificações limpas para o Pie.
2. **ADB sem root é vantagem.** Um `debloat.conf` declarativo com `mise run revert` permite enxugar pesado sem risco de inutilizar a caixinha.
3. **Java puro com Views ainda brilha em `2 GB` de RAM.** Fazer fork de um launcher mínimo levou menos tempo do que brigar com temas prontos — e responde instantaneamente no S905.
4. **Entregue apps companheiros por releases verificados, não submódulos.** Um instalador com verificação SHA-256 mantém o repositório de setup enxuto e reprodutível.

## Próximos passos

O Mi Box 4 finalmente ficou silencioso, rápido e gostoso de usar toda noite. Se algum dia eu atualizar para o Android `12`, as checagens de SDK no `tune.sh` já estão prontas — até lá, `PI.3933` com `61%` de disco, tela azul-marinho limpa e busca por voz funcionando não pede mais nada.

Veja a [página do projeto setup-mibox4](projects-setup-mibox4-pt.html), a continuação no [RJ Super Launcher](projects-rj-launcher-pt.html) ([artigo sobre o launcher com API e MCP para IA](posts-rj-launcher-android-tv-ia-api-mcp.html)), o [RJ Files](projects-rj-files-pt.html) ([história completa](posts-rj-files-seletor-pastas-android-tv.html)), o [setup-motog8power](projects-homelab-motog8power-pt.html) e o [rj-home-skill](projects-rj-home-skill-pt.html).
