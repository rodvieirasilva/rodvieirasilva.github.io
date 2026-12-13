---
title: phone-status
slug: phone-status-pt
date: 2026-12-12
language: pt
translates: projects-phone-status
tags: go, android, homelab, cli, self-update
description: Um binário pequeno em Go que reporta estatísticas de celular Android/Linux, serviços TCP e atualizações de apps em texto ou JSON - e se atualiza sozinho a partir das releases do GitHub.
extra:
  language: Go
  repo_url: https://github.com/rodvieirasilva/phone-status
  technologies: ["Go", "Android", "procfs/sysfs", "GitHub API", "TOML", "Contrato JSON", "Self-update SHA-256"]
  featured: false
---

**phone-status** é um binário pequeno em Go que reporta a saúde de um celular Android transformado em servidor de casa (ou de qualquer máquina Linux) - bateria, CPU, load, memória, disco, Wi-Fi, serviços TCP e atualizações de apps pendentes - em texto legível ou JSON estável, serve tudo via HTTP para um dashboard e se atualiza sozinho a partir das próprias releases no GitHub.

## O que faz

- **`stats`** - bateria, CPU %, temperatura, load, RAM, disco, sinal de Wi-Fi, contadores de rede, uptime e um resumo agregado de saúde, lidos de `/proc` e `/sys` por trás de uma interface de sistema de arquivos testável.
- **`services`** - sondagem TCP das portas configuradas (SSH, DNS, Caddy, AdGuard, APIs de mensageria...), com timeout configurável.
- **`updates`** - compara a versão instalada de cada app configurado (de um arquivo de versão ou de um comando) com a última release, e reporta `ok`, `new` ou `unknown`.
- **`serve`** - JSON em `/stats` compatível com o Glance, com checagens de atualização em cache e endpoints opcionais sem autenticação `/update` + `/update/status`.
- **`update`** - auto-atualização: resolve o asset da release para a plataforma, verifica o checksum SHA-256 e troca o binário em execução de forma atômica.
- **Config em camadas** - flags > ambiente > arquivo TOML > padrões, com `config --init` escrevendo cada opção e `config` imprimindo o resultado resolvido.

## Por dentro

- Go, biblioteca padrão primeiro; a única dependência é `BurntSushi/toml`.
- Os nomes dos campos JSON são contrato consumido pelos templates do Glance, então campos só são adicionados, nunca renomeados.
- A busca pela última versão é uma fonte nomeada (`source = "github"` hoje) atrás de uma interface `Getter`, então outros backends de release podem ser adicionados sem mudar o formato da config.
- As releases são geradas pelo GoReleaser para linux/darwin/windows em amd64/arm64, com checksums publicados junto dos arquivos.

## Artigo Relacionado

- [Como Meu Celular Aprendeu a Checar as Próprias Atualizações](posts-phone-status-checador-de-atualizacoes.html) - a história do projeto, o bug silencioso do `unknown` e a fonte de release configurável.
- [Do DragonBoard ao Moto G8 Power: uma nova casa para o homelab](posts-homelab-do-dragonboard-ao-motog8power.html) - o homelab para o qual foi feito.
