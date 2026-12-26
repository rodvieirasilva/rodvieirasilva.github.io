---
language: pt
title: setup-philipstv
slug: setup-philipstv-pt
date: 2026-11-22
translates: projects-setup-philipstv
tags: philips-tv, jointspace, smart-tv, reverse-engineering, dhcp, uart, homelab, bash, python
description: Ferramentas de rede, notas de hardware e uma investigação em cinco camadas de firmware e DHCP para uma TV Philips 47PFL8008G/78 (L12M3.1L LA, 2013) no homelab.
extra:
  language: Shell
  repo_url: https://github.com/rodvieirasilva/setup-philipstv
  image: static/projects/setup-philipstv.png
  technologies: ["Bash", "Python", "JointSpace API", "BusyBox", "UART", "AdGuard Home", "mise", "Bats"]
  featured: false
---

O **setup-philipstv** documenta tudo o que foi verificado na prática em uma **Philips 47PFL8008G/78** de 2013 (chassi `L12M3.1L LA`, SoC MediaTek `MT5396`) rodando a plataforma proprietária NetTV Linux ao lado do [`setup-mibox4`](projects-setup-mibox4-pt.html) na sala. Operado a partir do [`setup-asus`](projects-setup-asus-pt.html) e integrado ao [`setup-motog8power`](projects-homelab-motog8power-pt.html), o repositório reúne diagnósticos da API JointSpace v1, pesquisa de firmware, uma suíte de diagnóstico DHCP, guia de dump USB pelo menu de serviço SAM, diagramas de ligação UART sem abrir a TV e quarentena DNS na rede local.

## O que ele faz

- **Diagnóstico JointSpace v1 (`mise run status` / `mise run probe`)** — consulta `/1/system`, `/1/audio/volume` e `/1/sources` na porta `1925`, mapeia quais rotas v1 e v6 respondem (`200`, `403`, `404`) e registra o comportamento do Wake-on-LAN em standby.
- **Pesquisa de contêineres UPG (`docs/upg-firmware.md`)** — compara o formato mais novo `NFWB` (submódulo `MajorTomSec/UPG_Tools`) com o antigo `OPLF` de 2014 (`unixtract`), lista as 19 partições (`kern`, `root`, `3rdp`, `nvrm`, `edid`...) e documenta a busca da chave AES-128 em 375 candidatos públicos e no próprio dump da NVM.
- **Investigação DHCP em cinco camadas (`docs/dhcp-injection-investigation.md` + `scripts/exploit-dhcp/`)** — traz um servidor DHCP diagnóstico em Python filtrado por MAC (`dhcp_inject.py`), um validador RFC 2132 (`decode_dhcp.py`), um listener HTTP/TCP de callback (`listener.py`) e uma matriz isolada de 520 combinações de shell (`shell_harness.sh`) executada em Bash e no BusyBox `1.15.3` `ash` compilado localmente.
- **Menu de serviço SAM e análise de dumps USB (`docs/usb-service-dump.md`, `docs/tv-dumps-analysis.md`)** — passo a passo para preparar o pendrive FAT32 e copiar os arquivos `T2U`/`U2T` via `062596 + INFO`, mostrando que a NVM é uma EEPROM em texto plano, o EDID segue o padrão VESA e a lista de canais `CHTB` usa streams `DEFLATE` puros em vez de criptografia.
- **Guia de acesso UART externo (`docs/uart-access.md`)** — pinagem e diagramas anotados do Conector 9 traseiro (acessível sem remover a tampa), identificação dos pinos com multímetro e opções de cabo USB ativo ou ponte de rede com `ser2net`.
- **Quarentena DNS por cliente (`docs/tv-dns-queries.md`)** — cataloga os domínios consultados pela TV nos logs do AdGuard Home (`nettvservices.com`, `zeasn.tv`, `certs.opera.com`, `imasdk.googleapis.com`) e a política declarativa somente-LAN aplicada no [`setup-motog8power`](projects-homelab-motog8power-pt.html).

## Por baixo

- **Higiene de privacidade no repositório** ([`2b48ef2`](https://github.com/rodvieirasilva/setup-philipstv/commit/2b48ef2727e781f8f180f1de05dea0f187dd6a2e), [`e8e546a`](https://github.com/rodvieirasilva/setup-philipstv/commit/e8e546a607df234d5af489f3157c58d322a1a063)) — IPs reais, MACs, códigos de produção, firmwares proprietários, PDFs de manual de serviço e dumps da NVM ficam fora do git (`device.local.txt`, `tv-dumps/`), usando apenas endereços de documentação RFC 5737 nos exemplos e testes.
- **Checklists de engenharia do [ai-utils](projects-ai-utils-pt.html)** ([`fcb6400`](https://github.com/rodvieirasilva/setup-philipstv/commit/fcb640018f97c57e05296480e1368c233c701d81)) — todos os scripts usam `set -euo pipefail`, resolução de caminhos via `BASH_SOURCE[0]` e `-h`/`--help`; validados localmente e no GitHub Actions com `mise run check` (`bash -n`, `shellcheck -S warning`, `shfmt -d -i 2 -ci`, `ruff check`, testes E2E em Bats com servidor JointSpace simulado, testes Python de DHCP/listener e `gitleaks`).

## Artigo Relacionado

- [Cinco Tomadas, 375 Chaves AES e Zero Root: A Saga Tentando Hackear Minha TV Philips 2013](posts-tentando-fazer-root-tv-philips-47pfl8008g.html) — o relato completo e sem filtros: caçar firmware `OPLF` criptografado, transformar o celular do homelab em servidor DHCP temporário, rodar 520 testes de shell no BusyBox `1.15.3`, extrair a EEPROM pelo SAM e fechar o dia com quarentena DNS e um guia UART pronto.
