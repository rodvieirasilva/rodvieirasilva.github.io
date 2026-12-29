---
title: SoundThis
slug: soundthis-pt
date: 2026-12-05
language: pt
translates: projects-soundthis
tags: rust, linux, audio, omarchy, docker, openapi, lan-mouse
description: Servidor de streaming de áudio em tempo real para Omarchy Linux com baixíssima latência (~30–50ms) via WebSockets e Web Audio API — combinado todo dia com o lan-mouse num setup com dois notebooks.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/soundthis
  image: static/projects/soundthis.png
  technologies: ["Rust", "Axum", "PipeWire", "WebSockets", "Web Audio API", "GTK4", "Vite", "OpenAPI", "Docker", "Omarchy"]
  featured: true
---

**SoundThis** captura o áudio do desktop no **Omarchy Linux** (PipeWire / PulseAudio) em tempo real e transmite para qualquer navegador na rede local (notebooks, smartphones, tablets, smart TVs) com latência ultrabaixa (~30–50 ms). Usado todos os dias ao lado do [`lan-mouse`](https://github.com/feschber/lan-mouse) para transformar uma mesa com dois notebooks em uma estação unificada: um teclado, um mouse e um único fone, sem instalar nenhum cliente.

## Destaques

- **Par Diário de Multi-Notebooks com o `lan-mouse`:** Enquanto o [`lan-mouse`](https://github.com/feschber/lan-mouse) compartilha teclado e mouse pela rede local, o SoundThis entrega o áudio do notebook secundário em uma aba fixa do navegador no notebook principal — sem trocar de fone, sem cabos extras e sem brigar com Bluetooth.
- **Performance Nativa em Binário Único:** Escrito em **Rust** (`Axum` + `Tokio`) com cliente web **Vite + TypeScript** embutido em arquivo único (`include_str!`), app desktop nativo **GTK4 / Libadwaita** ([`81cf8dc`](https://github.com/rodvieirasilva/soundthis/commit/81cf8dcce4d745eef7738e3fd82b145279dc6d5a)) e widget para a barra do **Omarchy** (`Panel.qml`) — inicialização em menos de 3 ms, consumo de ~7 MB de RAM, `< 0,5%` de CPU e zero dependências externas em runtime.
- **Sincronização de Temas em 0 ms (Event-Driven):** Monitora a paleta ativa do Omarchy via `inotify` ([`9c27319`](https://github.com/rodvieirasilva/soundthis/commit/9c27319d05220d9b244d75a28283484877408d22)) e envia atualizações ao vivo por WebSockets para o cliente web, app GTK4 e widget da barra simultaneamente.
- **API Versionada e Documentação Interativa (`v0.6.0`):** Expõe endpoints `/api/v1/*` com documentação **OpenAPI 3.1 e Swagger UI** embutida ([`33de66f`](https://github.com/rodvieirasilva/soundthis/commit/33de66f33813dbf65b5fde635901aedf5d3344a9)), além de redirecionamento `308 Permanent Redirect` para rotas legadas sem versão.
- **Zero Instalação no Cliente e Pausa/Retomada Sem Atraso:** Qualquer dispositivo com navegador moderno na rede local pode ouvir instantaneamente via PCM estéreo 48 kHz de 16 bits em WebSockets e Web Audio API. Clientes pausados descartam pacotes no servidor ([`9ddd25d`](https://github.com/rodvieirasilva/soundthis/commit/9ddd25dbe63896d3fcfa55139a092f63a168e850)), garantindo retomada imediata sem áudio acumulado.
- **Container Alpine Não-Root e Releases Multi-Arquitetura:** Oferece imagem Docker minimalista baseada em **Alpine Linux** sem privilégios de root com healthchecks de liveness/readiness ([`6fe94dc`](https://github.com/rodvieirasilva/soundthis/commit/6fe94dc4423fd307ce22d0fbb6c57599a52d87f8)), além de releases automatizados `x86_64` e `aarch64` no GitHub e empacotamento `PKGBUILD` para Arch Linux ([`omacom/omarchy-pkgs#2637`](https://github.com/omacom/omarchy-pkgs/pull/2637)).

## Desafios de Engenharia e Lições Aprendidas

Desenvolver e evoluir o SoundThis desde o protótipo inicial de 519 linhas em Python ([`ee55e35`](https://github.com/rodvieirasilva/soundthis/commit/ee55e3594660c36e0a925f8c30bef0ea19b9696f)) até a [`v0.6.0`](https://github.com/rodvieirasilva/soundthis/releases/tag/v0.6.0) e a revisão completa com os checklists do [ai-utils](projects-ai-utils-pt.html) ([PR #58](https://github.com/rodvieirasilva/soundthis/pull/58)) trouxe lições práticas de sistemas, web e DevOps:

1. **Versionamento de API com Wildcards sem Loops de Redirecionamento**
   Ao migrar as rotas para `/api/v1/*`, os redirecionamentos genéricos (`/api/{*path}` e `/v1/{*path}`) inicialmente faziam requisições inexistentes em `/api/v1/...` caírem no wildcard e redirecionarem para `/api/v1/v1/...` (`308`) em vez de retornar `404`. Adicionar uma verificação explícita para o prefixo `v1` ([`efbb965`](https://github.com/rodvieirasilva/soundthis/commit/efbb965a89818c310e80bd7202955098300808fd)) resolveu o loop mantendo a compatibilidade retroativa.

2. **Hardening para Container Alpine Não-Root**
   Migrar o container Docker para uma base minimalista **Alpine Linux** rodando como usuário sem privilégios revelou dois detalhes sutis:
   - A compilação do crate TLS `ring` no Alpine exigiu adicionar `perl` no estágio de build do Rust.
   - Trocar o usuário de execução de `root` para `soundthis` quebrou a autenticação do PulseAudio no `docker-compose.yml`, pois o cookie ainda estava montado em `/root/.config/pulse/cookie:ro` em vez de `/home/soundthis/.config/pulse/cookie:ro` ([`6fe94dc`](https://github.com/rodvieirasilva/soundthis/commit/6fe94dc4423fd307ce22d0fbb6c57599a52d87f8)).
   - Incluir `HEALTHCHECK` usando o `wget` nativo do Alpine contra `/health` garantiu verificação de readiness/liveness sem inflar a imagem.

3. **Testes E2E Determinísticos com Playwright em CI Headless**
   Validar streaming de áudio real, interações no **Swagger UI**, recarga de tema ao vivo, zero erros de console, zero `404`s e estabilidade de memória no GitHub Actions exigiu maior resiliência na inicialização do servidor, checagem do PulseAudio e isolamento estrito entre testes.

4. **Empacotamento Arch Sem Mocks e Pipeline Multi-Arquitetura**
   Em vez de mockar `makepkg` ou `pacman`, os testes de pacote validam o ciclo real de build do `PKGBUILD` e execução em container Arch Linux. Cada release sincroniza a versão em 8 arquivos do repositório, gera tarballs `x86_64` e `aarch64` via GitHub Actions, fixa os hashes SHA256 no `pkg/PKGBUILD` e atualiza o PR upstream em [`omacom/omarchy-pkgs#2637`](https://github.com/omacom/omarchy-pkgs/pull/2637).

5. **Ciclo de Vida Desktop Nativo e Diagnóstico de Áudio**
   Sair de uma primeira janela Qt Quick embutida ([`9f5ff27`](https://github.com/rodvieirasilva/soundthis/commit/9f5ff27e1310296d14e5aebd306b1107bc4c9960)) para **GTK4 / Libadwaita** compilado ([`81cf8dc`](https://github.com/rodvieirasilva/soundthis/commit/81cf8dcce4d745eef7738e3fd82b145279dc6d5a)) eliminou dependências de runtime do Qt, trazendo foco de instância única e transição transparente para segundo plano via `systemd` (`keep_streaming`). Na captura de áudio, a recuperação automática ([`d332acf`](https://github.com/rodvieirasilva/soundthis/commit/d332acf71fb8f15b4e1a784b9dd20e8b3d5d3422)) e o redirecionamento do `stderr` do `parec` para um logger assíncrono em nível `debug` garantiram visibilidade real para falhas no PipeWire/PulseAudio.

6. **Robustez Full-Stack e Padrões de Qualidade**
   Todas as alterações passam por cobertura `>= 80%` em Rust (`cargo llvm-cov`) e TypeScript (`Vitest`), `clippy -D warnings` e ESLint com zero avisos, testes E2E no Playwright e varredura automatizada de segredos com `Gitleaks` ([`2b47d66`](https://github.com/rodvieirasilva/soundthis/commit/2b47d662e40c9c3caa8260c7b1a6c86255a3e33d)). Uma auditoria recente ([PR #58](https://github.com/rodvieirasilva/soundthis/pull/58)) adicionou escritas atômicas (temp + `fsync` + `rename`), suporte XDG completo, encerramento gracioso com `SIGTERM`/`SIGINT`, cabeçalhos de segurança + `/healthz`/`/readyz`/`/version`/`/llms.txt`, polling assíncrono no GTK4, `--json` e variáveis `SOUNDTHIS_*` na CLI, ajustes WCAG no cliente web e zero avisos de `shellcheck` em todos os scripts.

## Artigos Relacionados

- [Um Fone Para Dois Notebooks: Como Uso o SoundThis com o lan-mouse Todo Dia](posts-soundthis-streaming-de-audio-rust.html)
- [Personalizando Cada Tela no Omarchy 4.6: Boot, Login, Desligamento e Toggle de Monitores](posts-omarchy-4-6-personalizando-cada-tela.html)
- [Criei uma Webcam Linux Tolerante a Falhas em Rust Para Minha Defesa do MBA Não Cair](posts-phonecam-webcam-virtual-rust.html)
