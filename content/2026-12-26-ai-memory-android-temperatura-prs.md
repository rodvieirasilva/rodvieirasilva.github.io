---
language: pt
stream: posts
title: "Como Coloquei o ai-memory no Meu Homelab de Celular — e Mandei os Dois PRs para a v3.8.0"
slug: ai-memory-android-temperatura-prs
date: 2026-12-26
translates: posts-ai-memory-android-temperature-prs
extra:
  image: static/posts/covers/posts-ai-memory-android-temperatura-prs.png
  mermaid: true
tags: rust, android, termux, homelab, mcp, ai, github-actions, open-source
description: De um binário glibc que se recusava a rodar no Android até um provedor que rejeitava qualquer temperatura diferente de 1.0 — como dois PRs mergeados entraram no ai-memory v3.8.0 e me deixaram apagar 58 MB de artefatos compilados na mão.
---

O binário estava bem ali na pasta, com permissão de execução, 56 MB de Rust compilado para `aarch64` — e o Android jurava que o arquivo não existia: `bash: ./ai-memory-linux-aarch64: No such file or directory`. Cinco dias depois, as duas correções que fiz para o meu Moto G8 Power rooteado saíram oficialmente no [ai-memory `v3.8.0`](https://github.com/akitaonrails/ai-memory/releases/tag/v3.8.0), e eu pude apagar quase 58 MB de artefatos compilados na mão do repositório do homelab.

Esta é a história do [PR #3009](https://github.com/akitaonrails/ai-memory/pull/3009) e do [PR #3116](https://github.com/akitaonrails/ai-memory/pull/3116), das revisões que deixaram os dois muito melhores e da ironia de o próprio servidor de memória acabar registrando os tropeços que tive enquanto contribuía com ele.

## De onde isso veio

O meu [homelab no celular](projects-homelab-motog8power-pt.html) — o Moto G8 Power rooteado para onde migrei em [Do DragonBoard ao Moto G8 Power](posts-homelab-do-dragonboard-ao-motog8power.html) — já roda AdGuard Home, Caddy, [telegram-mcp](posts-telegram-mcp-callbacks-webhook-privados.html), [waxum](posts-bots-conversando-com-bots.html), [phone-status](projects-phone-status-pt.html) ([checador de atualizações](posts-phone-status-checador-de-atualizacoes.html)) e [process-compose-webui](projects-process-compose-webui-pt.html) ([artigo](posts-process-compose-webui-pt.html)).

Quando comecei a usar agentes de código em vários repositórios e clientes diferentes — OpenCode, Antigravity (`agy`) e PicoClaw — cada nova sessão ainda acordava com amnésia. O [ai-memory](https://aimemory.sh/pt-br/) ([akitaonrails/ai-memory](https://github.com/akitaonrails/ai-memory)), criado em Rust pelo Fabio Akita, resolve isso de um jeito bem elegante: captura observações das sessões, consolida tudo numa wiki em Markdown pesquisável com SQLite FTS5 e embeddings locais (`all-MiniLM-L6-v2` rodando em Rust puro via Candle — sem GPU e sem runtime ONNX) e expõe tudo via MCP sobre HTTP e uma interface web `/web` somente leitura.

Subir isso no celular significava ter um único servidor de memória sempre ligado (`http://memory.home.arpa/mcp`, ouvindo em `127.0.0.1:49374` atrás do Caddy e supervisionado pelo `process-compose`), compartilhado entre o notebook e os agentes do próprio celular, plugado pelo [ai-utils](projects-ai-utils-pt.html) ([artigo dos checklists](posts-ai-utils-checklists-de-engenharia.html)). Era só baixar o binário `linux-aarch64` oficial no celular e ligar.

Pelo menos era o que eu achava.

## Ato I: O muro da glibc e o PR #3009

No papel, a arquitetura batia: `arm64-v8a`, `aarch64`, kernel Linux `4.14`. No aparelho, rodar o binário oficial `linux-aarch64` devolvia uma das mensagens de erro mais enganosas do Linux:

```bash
$ ./ai-memory-linux-aarch64 --version
bash: ./ai-memory-linux-aarch64: No such file or directory
exit code: 1
$ ./ai-memory-android-aarch64 --version
ai-memory 3.7.5
exit code: 0
```

O arquivo obviamente estava lá. O que não existia era o interpretador dinâmico ELF gravado no cabeçalho dele: `/lib/ld-linux-aarch64.so.1` (glibc). O Android usa bionic (`/system/bin/linker64`), então o kernel recusa executar o binário antes mesmo da função `main()` começar.

No notebook, a saída foi direta: apontar o Cargo para o linker `aarch64-linux-android30-clang` do Android NDK e fazer o cross-compile de `-p ai-memory-cli --target aarch64-linux-android`. Compilou limpo, subiu no Moto G8 Power e estabilizou em cerca de 143 MB de RSS já com o modelo local MiniLM de 384 dimensões carregado.

Por uns dois dias eu mantive um submódulo git, um script de 57 linhas para cross-compile e o binário de 57,8 MB commitado no [setup-motog8power](projects-homelab-motog8power-pt.html) ([`59af7e1`](https://github.com/rodvieirasilva/setup-motog8power/commit/59af7e1aad2d775e78cb964499e2dda2fe11951b)). Funciona uma vez, mas vira trabalho braçal a cada nova versão. Como os runners `ubuntu-latest` do GitHub já vêm com o Android NDK instalado, validei um workflow de release no meu fork primeiro e abri o [PR #3009](https://github.com/akitaonrails/ai-memory/pull/3009) mirando a branch `release/3.8`.

### A revisão que pegou uma corrida de 22 minutos

O Fabio mergeou o [PR #3009](https://github.com/akitaonrails/ai-memory/pull/3009) em [`723c928`](https://github.com/akitaonrails/ai-memory/commit/723c928f02a495adf6f61126140e5df2805f557b) com um commit de manutenção por cima que me rendeu uma lição ótima sobre pipelines multiplataforma.

Eu tinha colocado o build de Android num arquivo separado (`.github/workflows/release-android.yml`) que esperava um pouco e tentava anexar o `.tar.gz` à GitHub Release criada pelo `release.yml`. Na revisão, ele explicou exatamente por que isso quebraria numa tag de verdade:

> O workflow separado tinha uma condição de corrida. Ele terminava em cerca de 10 a 13 minutos e tentava o upload por mais 2, mas o `release.yml` só cria a release no GitHub depois que os jobs de macOS e Windows terminam — cerca de 22 minutos após a tag na v3.7.5. Numa tag real, o upload falharia. Além disso, ele rodava em tags que falham na validação de versão, disparava em todo PR que tocasse o arquivo, dava `contents: write` a um job de build e não estava em `.github/workflows/actions.lock`, o que quebraria o teste `packaging::github_actions_are_pinned_to_full_commits`.

Mover exatamente os mesmos passos de build com NDK para um job `android` dentro do `release.yml` (rodando depois de `validate-version`, sem permissão de escrita e subindo o artefato `ai-memory-android-aarch64` que o job `github-release` coleta automaticamente) resolveu os quatro pontos de uma tacada só.

### O teste bônus de TLS no aparelho real

No final do comentário do merge, o Fabio pediu para eu testar dois caminhos HTTPS no celular de verdade: uma chamada para provedor de LLM e o `ai-memory mcp-bridge` conectando em um servidor `https://`, desconfiando que o `rustls-platform-verifier` esperaria uma inicialização JNI que um processo no Termux não faz.

Testei os dois no Moto G8 Power e respondi direto na [#3009](https://github.com/akitaonrails/ai-memory/pull/3009):

- **Chamada de LLM via HTTPS:** funcionou (`llm-test --server` devolveu `ok: true` em `2609 ms`). Esse caminho usa `reqwest` + `rustls` com certificados nativos, lendo a loja de CAs do Android direto do sistema de arquivos — sem precisar de JVM.
- **`ai-memory mcp-bridge` em `https://`:** deu panic exatamente onde ele previu: `rustls-platform-verifier-0.7.1/src/android.rs:90: Expect rustls-platform-verifier to be initialized`. O DNS resolvia e o `curl` do Termux validava o mesmo certificado (`verify=0`); o bridge simplesmente caía procurando uma `JavaVM` e um `Context` do Android.

Nada substitui testar no hardware real — um teste de dois minutos transformou uma suspeita em arquivo, número de linha e causa raiz exata.

## Ato II: Importando 3.394 observações e batendo no muro da temperatura

Com o `ai-memory` de pé no celular, rodei o `ai-memory backfill` sobre o histórico que eu já tinha no OpenCode, no Antigravity e no Orca — trazendo sessões do [Many Equations](projects-manyequations-pt.html), [mymessages](projects-mymessages-pt.html), [phonecam](projects-phonecam-pt.html), [phone-status](projects-phone-status-pt.html), [SoundThis](projects-soundthis-pt.html), [UBack](projects-uback-pt.html), [process-compose-webui](projects-process-compose-webui-pt.html) e deste blog. Ver o banco SQLite crescer no celular deu gosto:

| Marco | Páginas da Wiki | Sessões | Observações | Tamanho |
| --- | --- | --- | --- | --- |
| Antes do backfill | 6 (8 versões) | 7 | 308 | 1,8 MiB |
| Após a primeira varredura | 41 (44 versões) | 41 | 2.950 | 6,8 MiB |
| Após consolidação | 43 (49 versões) | 41 | 2.950 | 7,0 MiB |
| Após bootstraps dos repos | 71 (82 versões) | 48 | 3.394 | 8,1 MiB |

Aí liguei o consolidador e o bootstrap com LLM apontando para o SubQ, um provedor compatível com a API da OpenAI, reiniciei o servidor e dei de cara com o segundo muro:

```
Unsupported value: 'temperature' must be 1.
```

As rotinas do `ai-memory` escolhem temperaturas baixas de propósito — `0.2` para consolidação e bootstrap, `0.1` para o ciclo de auto-melhoria — porque saída estruturada e previsível costuma ser o ideal. O problema é que vários endpoints compatíveis com OpenAI e modelos de raciocínio recusam qualquer valor diferente do padrão (`1.0`), a mesma família de erro registrada na issue [#851](https://github.com/akitaonrails/ai-memory/issues/851).

### Um decorator em vez de condicionais espalhadas (PR #3116)

Em vez de espalhar exceções por cada rotina, adicionei uma única configuração no nível do operador no [PR #3116](https://github.com/akitaonrails/ai-memory/pull/3116) ([`dabfa5d`](https://github.com/akitaonrails/ai-memory/commit/dabfa5daab83ab75cbd0ad28a27d54a635dc03fc)): `llm_temperature` no `config.toml` (ou `AI_MEMORY_LLM_TEMPERATURE` no ambiente). Quando não configurada, cada tarefa mantém seu valor padrão (`0.2` / `0.1`). Quando definida, o servidor valida o intervalo `0.0..=2.0` na inicialização (falhando imediatamente se estiver fora da faixa) e envolve o `Arc<dyn LlmProvider>` construído em um decorator `TemperatureOverride` (`crates/ai-memory-llm/src/temperature.rs`):

```rust
pub struct TemperatureOverride {
    inner: Arc<dyn LlmProvider>,
    temperature: f32,
}

impl TemperatureOverride {
    fn apply(&self, mut request: ChatRequest) -> ChatRequest {
        request.temperature = Some(self.temperature);
        request
    }
}
```

Envolver na fronteira do provedor trouxe um ganho arquitetural sutil que o Fabio destacou ao aprovar e mergear o [#3116](https://github.com/akitaonrails/ai-memory/pull/3116) ([`170733e`](https://github.com/akitaonrails/ai-memory/commit/170733e1018e0fbcbea47fab52834107a5743dc3), acompanhado do commit de documentação [`c90f289`](https://github.com/akitaonrails/ai-memory/commit/c90f2896e34b644f3c3ed24bedf75a38a9038977)):

> O decorator cobre todos os métodos de `LlmProvider`, a checagem de faixa falha fechado na inicialização, e as regras de Anthropic, Bedrock e Copilot que removem `temperature` para modelos que não aceitam o campo rodam depois do override — então esses modelos continuam recebendo a requisição sem `temperature`.

Como o `TemperatureOverride` fica por fora da implementação do provedor, modelos como o Claude 4.7+ que não aceitam nenhum campo `temperature` continuam tendo o parâmetro removido antes de a requisição sair pela rede.

## A reviravolta meta: o ai-memory lembrou dos próprios erros de CI do PR

Deixar o PR #3116 verde no meu fork antes de abrir upstream esbarrou em três travas de qualidade do repositório — e, sinceramente, cada uma me fez admirar ainda mais o projeto:

| Falha no CI | O que disparou | Correção |
| --- | --- | --- |
| `error[E0063]` em `evals/src/ab.rs` e `qa.rs` | Adicionar `temperature: Option<f32>` em `ProviderConfig` quebrou literais da struct na crate `evals/` (e na pressa da primeira correção eu ainda soltei o campo fora da chave de fechamento!) | Atualizei todos os literais de `ProviderConfig` no workspace inteiro |
| `every_cli_diagnostic_has_a_catalog_entry` | A nova mensagem de erro de faixa em `config.rs` ainda não estava traduzida | Adicionei a entrada nos catálogos `diagnostics.ftl` de `en`, `pt-BR` e `es-AR` |
| `github_actions_are_pinned_to_full_commits` | Os pins de actions no workflow divergiram de `.github/workflows/actions.lock` | Mantive os pins como SHAs completos de 40 caracteres sincronizados com o `actions.lock` |

E aqui veio a parte que me fez rir sozinho escrevendo este texto. Como o meu agente de código já estava conectado ao `ai-memory` do Moto G8 Power durante aquelas sessões, o próprio ciclo de auto-melhoria do `ai-memory` assistiu a essas três falhas de CI e gerou sozinho páginas permanentes de armadilhas na wiki (`gotchas/ai-memory-provider-config-literal.md`, `gotchas/ai-memory-locale-catalog.md`, `gotchas/ai-memory-actions-pin-lock.md`), além de uma regra de projeto (`_rules/agy-ai-memory-mcp.md`) explicando por que o Antigravity deve sempre falar com o `ai-memory` via MCP HTTP remoto em vez de chamar um binário local que não está no `PATH`.

Quando sentei para escrever este post e consultei o servidor de memória do celular, os commits exatos, as mensagens de erro e os números das sessões estavam todos me esperando lá.

## Como ficou a arquitetura depois da v3.8.0

```mermaid
flowchart LR
    Agents["OpenCode / agy / PicoClaw"] -->|"MCP HTTP"| Caddy["Caddy :80"]
    Caddy --> AM["ai-memory :49374"]
    AM --> DB["SQLite + MiniLM"]
    AM -->|"llm_temperature=1.0"| LLM["API de LLM"]
    GH["GitHub v3.8.0"] -.->|"ua + SHA-256"| AM
```

Em 22 de dezembro de 2026 saiu o **[ai-memory `v3.8.0`](https://github.com/akitaonrails/ai-memory/releases/tag/v3.8.0)** — 51 adições, 4 mudanças e 58 correções, resumidos no [changelog oficial da v3.8.0](https://aimemory.sh/pt-br/download/#changelog). Ver o card de build Android arm64 para Termux em destaque na página da versão, junto do `llm_temperature` no changelog completo, deu um baita orgulho.

E o melhor commit da semana inteira foi um commit de remoção. No [setup-motog8power](projects-homelab-motog8power-pt.html) [`396f326`](https://github.com/rodvieirasilva/setup-motog8power/commit/396f326fe166e3a6756a07d2dd7eec42a0a6499a), eu removi `submodules/ai-memory`, apaguei o binário de 57,8 MB em `artifacts/ai-memory/` e joguei fora o script `build-ai-memory.sh` de 57 linhas. Agora o atualizador `ua` do próprio celular baixa `ai-memory-android-aarch64.tar.gz` e seu `.sha256` direto das Releases do GitHub, valida o checksum, troca o binário e reinicia o `ai-memory` pelo `process-compose`. No lado do notebook e do PicoClaw, o [ai-utils](projects-ai-utils-pt.html) [`8d80ae7`](https://github.com/rodvieirasilva/ai-utils/commit/8d80ae721e1f9d175f40a91727a6ada8eada9004) configura o endpoint MCP remoto, os hooks e as skills com um comando.

## O que aprendi

- **Arquitetura de CPU igual é só metade da ABI.** Um binário `aarch64` compilado para glibc e outro para bionic parecem idênticos até o kernel procurar `/lib/ld-linux-aarch64.so.1` e devolver `No such file or directory`.
- **Workflows de release separados escondem condições de corrida.** Testar no fork passa quando a release já existe; incorporar o job de Android no `release.yml` eliminou a corrida de 10 minutos contra 22 minutos e removeu permissões `contents: write` desnecessárias.
- **Decorator vence flags espalhadas.** Um único wrapper `TemperatureOverride` cobriu todos os métodos de `LlmProvider` sem tocar nas rotinas internas e ainda preservou as regras específicas de cada provedor lá na ponta.
- **Testes rígidos no repositório são um presente para quem chega de fora.** Verificações automáticas dos catálogos `diagnostics.ftl` e dos pins em `actions.lock` transformam conhecimento implícito em erros rápidos e claros no CI.
- **A melhor recompensa de mandar código upstream é apagar seus scripts de build.** Trocar um submódulo e um binário de 58 MB no git por um download oficial validado por SHA-256 se paga a cada execução do `ua`.

## Próximos passos

Dois próximos passos nasceram direto da conversa no [PR #3009](https://github.com/akitaonrails/ai-memory/pull/3009): ensinar o `install.sh` e o `ai-memory upgrade` a reconhecerem o Termux/Android automaticamente, e fazer o `ai-memory mcp-bridge` sobre HTTPS usar raízes nativas no Android sem depender de uma JVM para o `rustls-platform-verifier`. No celular, também quero explorar as outras novidades do [changelog da `v3.8.0`](https://aimemory.sh/pt-br/download/#changelog) — especialmente `[recall] extra_scopes` para cruzar conhecimento entre repositórios e os diagramas Mermaid renderizados no servidor na interface `/web`.

Os dois PRs mergeados já entraram na seção de Contribuições Open-Source do meu [currículo](resume-pt.html). O servidor do homelab está documentado em [HomeLab: Servidor Doméstico Moto G8 Power](projects-homelab-motog8power-pt.html), a configuração dos agentes no [ai-utils](projects-ai-utils-pt.html), e os capítulos anteriores dessa jornada no celular são [callbacks de webhook privados no telegram-mcp](posts-telegram-mcp-callbacks-webhook-privados.html), [Compilar, Conectar, Conversar: waxum no Meu Homelab de Celular](posts-bots-conversando-com-bots.html) e [process-compose-webui](posts-process-compose-webui-pt.html).
