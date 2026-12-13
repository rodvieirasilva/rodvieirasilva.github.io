---
title: SoundThis
slug: soundthis-pt
date: 2026-12-05
language: pt
translates: projects-soundthis
tags: rust, linux, audio, omarchy, docker, openapi
description: Servidor de streaming de áudio em tempo real para Omarchy Linux com baixíssima latência (~30–50ms) via WebSockets e Web Audio API.
extra:
  language: Rust
  repo_url: https://github.com/rodvieirasilva/soundthis
  image: static/projects/soundthis.png
  technologies: ["Rust", "Axum", "PipeWire", "WebSockets", "Web Audio API", "GTK4", "Vite", "OpenAPI", "Docker", "Omarchy"]
  featured: true
---

**SoundThis** captura o áudio do desktop no **Omarchy Linux** (PipeWire / PulseAudio) em tempo real e transmite para qualquer navegador na rede local (smartphones, notebooks, tablets, smart TVs) com latência ultrabaixa (~30–50ms).

## Destaques

- **Performance Nativa em Binário Único:** Escrito em **Rust** (`Axum` + `Tokio`) com cliente web **Vite + TypeScript** embutido em arquivo único (`include_str!`), app desktop nativo **GTK4 / Libadwaita** e widget para a barra do **Omarchy** (`Panel.qml`) — inicialização em menos de 3ms, consumo de ~7MB de RAM e zero dependências externas em runtime.
- **Sincronização de Temas em 0ms (Event-Driven):** Monitora a paleta ativa do Omarchy via `inotify` e envia atualizações ao vivo por WebSockets para o cliente web, app GTK4 e widget da barra simultaneamente.
- **API Versionada e Documentação Interativa (v0.6.0):** Expõe endpoints `/api/v1/*` com documentação **OpenAPI 3.1 e Swagger UI** embutida, além de redirecionamento `308 Permanent Redirect` para rotas legadas sem versão.
- **Zero Instalação no Cliente e Pausa/Retomada Sem Atraso:** Qualquer dispositivo com navegador moderno na rede local pode ouvir instantaneamente via PCM bruto em WebSockets e Web Audio API. Clientes pausados descartam pacotes no servidor, garantindo retomada imediata sem áudio acumulado.
- **Container Alpine Não-Root e Releases Multi-Arquitetura:** Oferece imagem Docker minimalista baseada em **Alpine Linux** sem privilégios de root com healthchecks de liveness/readiness, além de releases automatizados `x86_64` e `aarch64` no GitHub e empacotamento `PKGBUILD` para Arch Linux.

## Desafios de Engenharia e Lições Aprendidas

Desenvolver e evoluir o SoundThis até a **v0.6.0** trouxe desafios práticos importantes de sistemas, web e DevOps:

1. **Versionamento de API com Wildcards sem Loops de Redirecionamento**
   Ao migrar as rotas para `/api/v1/*`, os redirecionamentos genéricos (`/api/{*path}` e `/v1/{*path}`) inicialmente faziam requisições inexistentes em `/api/v1/...` caírem no wildcard e redirecionarem para `/api/v1/v1/...` (`308`) em vez de retornar `404`. Adicionar uma verificação explícita para o prefixo `v1` resolveu o loop mantendo a compatibilidade retroativa.

2. **Hardening para Container Alpine Não-Root**
   Migrar o container Docker para uma base minimalista **Alpine Linux** rodando como usuário sem privilégios revelou dois detalhes sutis:
   - A compilação do crate TLS `ring` no Alpine exigiu adicionar `perl` no estágio de build do Rust.
   - Trocar o usuário de execução de `root` para `soundthis` quebrou a autenticação do PulseAudio no `docker-compose.yml`, pois o cookie ainda estava montado em `/root/.config/pulse/cookie:ro` em vez de `/home/soundthis/.config/pulse/cookie:ro`.
   - Incluir `HEALTHCHECK` usando o `wget` nativo do Alpine contra `/health` garantiu verificação de readiness/liveness sem inflar a imagem.

3. **Testes E2E Determinísticos com Playwright em CI Headless**
   Validar streaming de áudio real, interações no **Swagger UI**, recarga de tema ao vivo, zero erros de console, zero `404`s e estabilidade de memória no GitHub Actions exigiu maior resiliência na inicialização do servidor, checagem do PulseAudio e isolamento estrito entre testes.

4. **Empacotamento Arch Sem Mocks e Pipeline Multi-Arquitetura**
   Em vez de mockar `makepkg` ou `pacman`, os testes de pacote validam o ciclo real de build do `PKGBUILD` e execução em container Arch Linux. Cada release sincroniza a versão em 8 arquivos do repositório, gera tarballs `x86_64` e `aarch64` via GitHub Actions, fixa os hashes SHA256 no `pkg/PKGBUILD` e atualiza o PR upstream em `omacom/omarchy-pkgs`.

5. **Ciclo de Vida Desktop Nativo e Diagnóstico de Áudio**
   Adotar **GTK4 / Libadwaita** compilado eliminou dependências de runtime do Qt, trazendo foco de instância única e transição transparente para segundo plano via `systemd` (`keep_streaming`). Na captura de áudio, redirecionar o `stderr` do `parec` para um logger assíncrono em nível `debug` garantiu visibilidade real para falhas no PipeWire/PulseAudio.

6. **Padrões Estritos de Qualidade e Segurança**
   Todas as alterações passam por cobertura `>= 80%` em Rust (`cargo llvm-cov`) e TypeScript (`Vitest`), `clippy -D warnings` e ESLint com zero avisos, testes E2E no Playwright e varredura automatizada de segredos com `Gitleaks` no `mise` e no CI.

## Artigo Relacionado

- [SoundThis: Transmitindo o Áudio do Desktop para Qualquer Navegador em Rust](posts-soundthis-streaming-de-audio-rust.html)
