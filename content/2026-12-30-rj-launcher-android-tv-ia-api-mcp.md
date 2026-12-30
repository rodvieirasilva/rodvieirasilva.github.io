---
language: pt
stream: posts
title: "Coloquei uma API e um Servidor MCP no Launcher da Minha TV para Agentes de IA Configurarem a Sala"
slug: rj-launcher-android-tv-ia-api-mcp
date: 2026-12-30
translates: posts-rj-launcher-ai-first-android-tv-api-mcp
extra:
  image: static/posts/rj-launcher-ai-first-android-tv-api-mcp/ai-theme.png
  mermaid: true
tags: android-tv, java, mcp, rest-api, ai, mibox4, homelab, themes
description: Como o launcher do meu Xiaomi Mi Box 4 de 2 GB ganhou uma API REST embarcada em NanoHTTPD, OpenAPI 3.1 automático, 28 ferramentas MCP, Design System com hot-reload e gerenciador de arquivos HTTP para agentes de IA configurarem a TV ao vivo.
---

Configurar uma interface de TV com um controle de cinco botões parece escrever uma carta pelo buraco da fechadura. Toda vez que eu queria ajustar uma cor, fixar um app novo, subir um papel de parede ou checar se um aplicativo instalado fora da loja tinha versão nova no GitHub no meu Xiaomi Mi Box 4 de `2 GB`, eu precisava brigar com o teclado na tela ou abrir o notebook para copiar arquivos via ADB.

Eu queria o exato oposto: pedir a um agente de IA *"muda a TV da sala para o tema Aurora, tira a marca `R ♥ J`, sobe esse GIF para o splash e verifica se há atualização dos apps"* — e ver a tela recarregar sozinha em menos de um segundo pelo Wi-Fi.

Essa vontade transformou o nosso fork enxuto no [RJ Super Launcher](projects-rj-launcher-pt.html) (APK R8 de `1.5 MB`, Java 8 puro, `NanoHTTPD`, `OpenAPI 3.1`, **28 ferramentas MCP** e **86 arquivos, todos com ≤ 300 linhas**).

![Tema Aurora editado por IA com cabeçalho personalizado e notificação ao vivo na TV](/static/posts/rj-launcher-ai-first-android-tv-api-mcp/ai-theme.png)
*Um `PATCH /api/v1/themes/current` seguido de `POST /api/v1/ui/toast`: a TV sai do RJ Navy para o Aurora Teal, troca o selo `R ♥ J` por `Living Room TV` e exibe o aviso ao vivo na tela.*

## De onde isso veio

Quatro dias antes, eu tinha terminado de enxugar o Xiaomi Mi Box 4 no [setup-mibox4](projects-setup-mibox4-pt.html) ([artigo de debloat e tuning do Mi Box 4](posts-mibox4-debloat-tuning-launcher-rj.html)), criado um `DocumentsProvider` próprio no [RJ Files](projects-rj-files-pt.html) ([artigo do seletor de pastas no Android TV](posts-rj-files-seletor-pastas-android-tv.html)) e mergeado um servidor MCP + REST local no [Tiviate](https://github.com/Amitk2108/tiviate) ([PR #204](https://github.com/Amitk2108/tiviate/pull/204), listado no [meu currículo](resume-pt.html)).

Assim que o Tiviate passou a falar HTTP e MCP no Wi-Fi da sala, o contraste ficou óbvio: eu já conseguia perguntar para um agente sobre canais de TV pela rede local, enquanto o **próprio launcher** continuava sendo um app azul-marinho estático, com atalhos engessados e invisível para o restante do meu homelab no [setup-motog8power](projects-homelab-motog8power-pt.html) ([Do DragonBoard ao Moto G8 Power](posts-homelab-do-dragonboard-ao-motog8power.html)).

## A primeira versão — e a revisão que pegou meus próprios atalhos

O primeiro salto ([`83d70db`](https://github.com/rodvieirasilva/rj-launcher/commit/83d70dbca12153d261838a405d642bbc08e7176c)) transformou o fork num nó de verdade do homelab:

- **Telemetria OTLP para o OpenObserve** enviando `system.cpu.*`, `system.memory.*`, `system.filesystem.*`, `system.network.io` e `system.uptime` a cada 60 segundos para o `mibox4` aparecer junto dos hosts Linux, além de `/metrics` (Prometheus) e `/statlite/metrics` (StatLite).
- **API REST local + servidor MCP Streamable HTTP** na porta `:8788` para listar e abrir apps, organizar favoritos e mostrar notificações discretas na TV.
- **Modal de configurações no controle remoto** e os primeiros testes JUnit + CI.

Depois fiz o que sempre faço antes de dar uma tarefa por encerrada: passei os checklists de backend, mobile e higiene de build do [ai-utils](projects-ai-utils-pt.html) ([artigo sobre os checklists de engenharia](posts-ai-utils-checklists-de-engenharia.html)) no meu próprio código.

Duas perguntas incômodas saltaram aos olhos na hora:

1. **Por que eu estava fazendo parser de HTTP na mão com `ServerSocket`?** Escrever parser HTTP manual é divertido até o dia em que chega chunked encoding, um cabeçalho inesperado ou upload binário.
2. **Por que o `openapi.json` era um arquivo estático mantido na mão?** Especificação estática apodrece no primeiro endpoint novo — e um agente de IA que confia numa spec desatualizada perde tempo chutando nomes de campos.

Em [`0dae6bb`](https://github.com/rodvieirasilva/rj-launcher/commit/0dae6bb9e64036b28fb9c8aa6b5cdff9d6f2e846) (lançado como [`v2.0.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.0.0)), joguei fora o loop HTTP manual e adotei o **`NanoHTTPD`** — uma única dependência em Java puro de ~55 KB, sem nenhuma dependência transitiva — protegido por um pool limitado de 4 workers para que nenhum cliente barulhento derrube uma caixinha de `2 GB`. Melhor ainda: o `OpenApiGenerator` passou a gerar o `GET /openapi.json` (OpenAPI 3.1) **em tempo de execução direto do catálogo de rotas do `ApiRouter`**, junto de um `GET /llms.txt` enxuto.

```mermaid
flowchart LR
  AI["Agente IA / Skill<br/>(curl ou MCP)"] -->|"REST :8788 / POST /mcp"| HTTP["NanoHTTPD + ApiRouter<br/>OpenAPI 3.1 · 28 Tools MCP"]
  HTTP --> UI["UI da TV e Temas<br/>Hot-Reload · Assets"]
  HTTP --> UPD["Updater GitHub Releases<br/>SHA-256 + PackageInstaller"]
  UI -->|"OTLP 60s"| OBS["OpenObserve<br/>motog8power"]
```

## Desenhando uma API que agentes de IA não precisam adivinhar

Colocar HTTP num app não o torna amigável para agentes. Se a IA precisa adivinhar nomes de tokens hexadecimais, intervalos válidos ou se uma mudança exige reinício, ela queima contexto e faz alterações frágeis.

Por isso desenhei o [RJ Super Launcher](projects-rj-launcher-pt.html) em torno de quatro regras pensadas para agentes (entregues entre a [`v2.0.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.0.0) e a [`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0) em [`0e8b896`](https://github.com/rodvieirasilva/rj-launcher/commit/0e8b89601e05c83976371acf21a7ead79aa00c5f)):

### 1. Entregar um manual vivo antes de qualquer alteração

Antes de mexer na TV, o agente consulta dois endpoints de descoberta somente leitura:

- **`GET /api/v1/themes/schema`** — devolve o tema ativo e cada token editável de cores, layout (`cardRadiusDp`, `heroRadiusDp`, `cardColumns`, `focusScale`), fundo (`style`, `image`, `imageOpacity`, `showHearts`), identidade (`headerTitle`, `appsTitle`, `watermarkText`, `badgeIcon`) e splash, já com tipos, limites mínimo/máximo, valores aceitos, assets disponíveis e exemplos JSON prontos.
- **`GET /api/v1/ui/config/schema`** — expõe todos os **22 parâmetros operacionais** com limites e padrões, depois de eu revisar constantes engessadas como `DEFAULT_MAX_BYTES`, `CONNECT_TIMEOUT_MS`, `READ_TIMEOUT_MS` e `MAX_REDIRECTS` e movê-las para a `LauncherConfig` recarregada ao vivo.

### 2. Merge parcial e hot-reload imediato na tela

Um agente não deveria precisar reenviar 40 campos só para trocar a cor de destaque ou remover a identidade `R ♥ J` em outro tema. O `PATCH /api/v1/themes/current` faz merge profundo das mudanças parciais sobre o tema ativo e atualiza a TV na hora — além de aceitar `"saveAs": "<slug>"` para salvar o resultado como um novo tema JSON na pasta `themes/` do aparelho:

```bash
curl -fsS -X PATCH -H 'Content-Type: application/json' \
  -d '{
    "base": "aurora",
    "branding": {"headerTitle": "Living Room TV", "badgeIcon": "home", "watermarkText": ""},
    "backdrop": {"style": "aurora", "showHearts": false}
  }' \
  http://mibox4.home.arpa:8788/api/v1/themes/current
```

No sofá, o mesmo Design System alimenta o modal **Super Settings** em 4 abas (tecla `MENU` ou ícone de ajustes na barra esquerda) — **Themes**, **Network & API**, **Favorites** e **System & Updates** — além de segurar `OK` em qualquer app para fixar, desafixar, ocultar, forçar parada ou abrir os detalhes do sistema.

![Tela inicial do RJ Super Launcher no tema RJ Navy com barra de 3 ícones](/static/posts/rj-launcher-ai-first-android-tv-api-mcp/home.png)
*Tema padrão `RJ Navy` com barra lateral de 3 ícones (`Home`, `Apps`, `Super Settings`), banner em destaque e identidade `R ♥ J` discreta.*

![Modal Super Settings exibindo a grade de temas do Design System](/static/posts/rj-launcher-ai-first-android-tv-api-mcp/themes.png)
*A aba `Themes` no controle exibe os 8 temas embutidos junto de temas JSON personalizados (`Nord Frost`, `Sunset Glow`) lidos direto da pasta do dispositivo.*

![Modal Super Settings mostrando aba Network & API com URLs REST/MCP e OpenObserve](/static/posts/rj-launcher-ai-first-android-tv-api-mcp/network-api.png)
*A aba `Network & API` mostra os endereços REST e MCP ativos, o status do envio para o OpenObserve e um botão para disparar coleta na hora.*

### 3. Zero cabo USB: gerenciador de arquivos HTTP para papéis de parede, GIFs e plugins

Assim que surgiu a ideia de papéis de parede próprios e splashes animados, ficou claro que eu não queria plugar cabo nenhum na TV só para copiar um JPEG ou um GIF.

Em [`0e8b896`](https://github.com/rodvieirasilva/rj-launcher/commit/0e8b89601e05c83976371acf21a7ead79aa00c5f) ([`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0)), criei uma API completa de arquivos restrita à pasta `themes/` do launcher (com validação contra travessia de diretórios, conferência de assinatura binária do arquivo e limites configuráveis):

| Operação | Endpoint | O que faz |
| :--- | :--- | :--- |
| **Listar pasta** | `GET /api/v1/themes/assets?dir=wallpapers` | Lista arquivos e subpastas com tamanho, tipo MIME e URL de download |
| **Enviar e recarregar** | `PUT /api/v1/themes/assets/{path}` | Grava `PNG`/`JPG`/`WebP`/`GIF`/`JSON` (ou plugins `.dex`/`.jar` opt-in, retornando `sha256`) e atualiza a TV na hora |
| **Baixar** | `GET /api/v1/themes/assets/{path}` | Devolve o arquivo bruto salvo na TV por HTTP |
| **Apagar** | `DELETE /api/v1/themes/assets/{path}` | Remove o arquivo e atualiza a interface |

No splash, os temas podem escolher entre `none`, `minimal`, `glow`, `particles`, `hearts`, `media` (`PNG`/`JPG`/`WebP` estático ou `GIF`/`WebP` animado) ou até o modo opcional **`plugin`** (`allowLocalDexPlugins: true`), que carrega um `SplashPlugin` Java compilado em `.dex`/`.jar` via `DexClassLoader` depois de validar o SHA-256 fixado e copiá-lo como somente leitura no `codeCache`.

### 4. Acesso duplo: MCP quando faz sentido, uma Skill enxuta no dia a dia

Mesmo com o launcher falando **Streamable HTTP MCP** (`POST /mcp` com 28 ferramentas, 8 recursos, proteção de `Origin`/DNS-rebinding e autenticação Bearer opcional), percebi que não precisava pendurar mais um servidor MCP sempre conectado nos agentes do [setup-asus](projects-setup-asus-pt.html) só para mexer na TV de vez em quando.

Em vez disso, instalei uma skill enxuta `rj-super-launcher` no [ai-utils](projects-ai-utils-pt.html) ensinando o fluxo com `curl` orientado pelos schemas. Zero conexões MCP ociosas no desktop, mas com o servidor MCP completo pronto sempre que um orquestrador ou automação da casa quiser chamadas JSON-RPC nativas.

## Auto-atualização do launcher — e o fim do submódulo git

Ainda sobrava um incômodo vindo do [setup-mibox4](projects-setup-mibox4-pt.html): compilar o launcher localmente a partir de um submódulo git toda vez que saía melhoria.

Assim como o [RJ Files](projects-rj-files-pt.html) migrou para APKs verificados no GitHub Releases, o [RJ Super Launcher](projects-rj-launcher-pt.html) ganhou um **auto-atualizador via GitHub Releases** tanto para **si mesmo** quanto para **apps acompanhados via configuração** (`PUT /api/v1/apps/updates/config`, como `app.rjfiles` ou SmartTube). Ele consulta o GitHub por HTTPS, valida o `.sha256`, checa DNS/SSRF em redirecionamentos e envia o APK direto ao `PackageInstaller` do Android — mantendo o `debug.keystore` fixo para atualizar no lugar sem perder o vínculo de tela inicial padrão.

No [setup-mibox4](projects-setup-mibox4-pt.html), isso permitiu apagar de vez o submódulo git do launcher (`5698b15`, atualização local do repositório) e baixar diretamente a release assinada [`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0).

![Grade de todos os apps no RJ Super Launcher](/static/posts/rj-launcher-ai-first-android-tv-api-mcp/apps.png)
*Grade de todos os apps com quantidade de colunas controlada pelo token `cardColumns` do tema ativo.*

## A refatoração que doeu no orgulho (e salvou a manutenção)

Logo depois de publicar a [`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0), tudo funcionava, o CI passava verde e o APK minificado pesava só **`1.5 MB`**. Aí conferi o tamanho dos arquivos contra a regra *"Avoid Large Files (~200–300 lines)"* do [ai-utils](projects-ai-utils-pt.html).

A `MainActivity.java` estava com **1.350 linhas**. Outras catorze classes ficavam entre 310 e 700 linhas.

Em duas rodadas disciplinadas de modularização — [`96b63d1`](https://github.com/rodvieirasilva/rj-launcher/commit/96b63d146cf5a9631b1e9a4269f9d2238bb7032a) e [`03a08e2`](https://github.com/rodvieirasilva/rj-launcher/commit/03a08e22be5be81003bdf88a8bf527a4b64b48ed) — dividi cada classe grande respeitando fronteiras claras de responsabilidade:

| Camada | Antes | Depois |
| :--- | :--- | :--- |
| **Tela inicial (`MainActivity.java`)** | `1.350` linhas numa única Activity | `289` linhas coordenando 9 módulos focados `ui/Home*` e `ShelfBuilder` |
| **Servidor HTTP e MCP** | Router, handler e serviço gigantes | Divididos em `BoundedHttpExecutor`, `AppAndUiApiHandler`, `ThemeApiHandler`, `McpToolDispatcher` e `ServiceControllerAdapter` |
| **Motor de temas e configuração** | Classes extensas de tokens e config | Divididas em `ThemeTokensBuilder`, `ThemeTokensSerializer`, `ThemeAssetValidator`, `ThemeDiskLoader`, `LauncherConfigBuilder` e `ConfigSchemaBuilder` |
| **Base inteira (`app/src/main/java`)** | 15 arquivos > 300 linhas | **86 arquivos Java, 0 arquivos > 300 linhas** (maior: `SuperLauncherService.java` com `299` linhas) |

Todas as camadas em Java puro mantiveram **≥ 80% de cobertura de linhas e métodos no JaCoCo**, o Android Lint seguiu em modo estrito (`warningsAsErrors = true`), os 6 testes BATS de scripts e o Gitleaks passaram limpos, e fechei atualizando todas as GitHub Actions para Node 24 ([`3caac9f`](https://github.com/rodvieirasilva/rj-launcher/commit/3caac9f1b4554077bedec326d84b2ee95f5fec8a)) e renovando os prints reais da interface ([`94e11ed`](https://github.com/rodvieirasilva/rj-launcher/commit/94e11eda42b753b37e95af5e72f99365395b530b)).

## O que aprendi

1. **Endpoints de schema separam uma API funcional de uma API boa para IA.** Entregar `/api/v1/themes/schema`, `/api/v1/ui/config/schema` e `/openapi.json` vivo elimina tentativa e erro logo na primeira chamada.
2. **Não vale escrever parser HTTP na mão quando existe uma biblioteca de 55 KB.** O `NanoHTTPD` resolveu uploads binários, cabeçalhos e query strings sem pesar na RAM nem no APK em um aparelho de `2 GB`.
3. **Muitas vezes uma Skill funciona melhor que um servidor MCP sempre conectado.** Manter o MCP ativo na TV ajuda automações dedicadas, enquanto uma `SKILL.md` enxuta no [ai-utils](projects-ai-utils-pt.html) deixa os agentes do dia a dia mais rápidos e leves.
4. **Respeitar o teto de 300 linhas se paga na hora.** Reduzir `MainActivity.java` de 1.350 para 289 linhas deixou foco de D-pad, prateleiras, splash e configurações independentes e fáceis de ler — tanto para mim quanto para qualquer agente.

## Próximos passos

O Mi Box 4 agora se atualiza direto do GitHub Releases, envia métricas para o OpenObserve e me deixa mudar o visual da TV da sala com uma frase do sofá. O próximo passo é brincar com plugins `SplashPlugin` temáticos para datas especiais e ligar notificações do homelab (como conclusão de backups ou alertas do [setup-motog8power](projects-homelab-motog8power-pt.html)) direto no `POST /api/v1/ui/toast`.

## Páginas Relacionadas

- Página do projeto: [RJ Super Launcher](projects-rj-launcher-pt.html) ([GitHub](https://github.com/rodvieirasilva/rj-launcher) · [`v2.1.0`](https://github.com/rodvieirasilva/rj-launcher/releases/tag/v2.1.0))
- Série Mi Box 4 e Android TV: [setup-mibox4](projects-setup-mibox4-pt.html) ([artigo de debloat e tuning do Mi Box 4](posts-mibox4-debloat-tuning-launcher-rj.html)) · [RJ Files](projects-rj-files-pt.html) ([artigo do seletor de pastas no Android TV](posts-rj-files-seletor-pastas-android-tv.html))
- Checklists e skills de engenharia: [ai-utils](projects-ai-utils-pt.html) ([artigo sobre os checklists de engenharia](posts-ai-utils-checklists-de-engenharia.html))
- Homelab e trajetória: [setup-motog8power](projects-homelab-motog8power-pt.html) ([artigo](posts-homelab-do-dragonboard-ao-motog8power.html)) · [setup-asus](projects-setup-asus-pt.html) · [Currículo](resume-pt.html) · [Sobre](about-pt.html)
