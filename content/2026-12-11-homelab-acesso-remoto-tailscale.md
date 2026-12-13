---
language: pt
stream: posts
title: "Mais Um Passo para o Servidor: do Cloudflare Tunnel ao Tailscale"
slug: homelab-acesso-remoto-tailscale
date: 2026-12-11
translates: posts-homelab-remote-access-tailscale
extra:
  image: static/posts/covers/posts-homelab-acesso-remoto-tailscale.png
tags: homelab, tailscale, cloudflare, android, termux, vpn, ssh
description: Escolhendo como acessar o homelab no celular de qualquer lugar - por que o Cloudflare Tunnel perdeu para o Tailscale, e o que foi preciso para rodar um daemon Tailscale num Android rooteado.
---

O [homelab no Moto G8 Power](posts-homelab-do-dragonboard-ao-motog8power.html) está rodando: DNS, DHCP, SSH, Caddy, o gateway do WhatsApp e um servidor MCP do Telegram. O próximo passo é óbvio - acessar tudo isso de qualquer lugar, não só do sofá. Este é o raciocínio que levou de uma ideia de Cloudflare Tunnel a uma malha Tailscale.

## A primeira ideia: Cloudflare Tunnel

O plano original era um [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/): uma conexão de saída gratuita do celular para a Cloudflare, sem abrir portas no roteador, com o Cloudflare Access na frente para a página de login.

Três problemas apareceram rápido:

1. **Subdomínios exigem um domínio.** Um tunnel nomeado mapeia hostnames de uma zona que você possui e gerencia na Cloudflare. Sem domínio, o "quick tunnel" gratuito dá um único hostname aleatório `trycloudflare.com` que muda a cada reinício - inútil para SSH ou para um favorito.
2. **Só HTTP.** O tunnel mapeia hostnames para portas locais; TCP arbitrário (como SSH) precisaria do `cloudflared access` em cada cliente de qualquer forma.
3. **A ideia de "logar uma vez" é autenticação de sessão.** O plano era uma página de login que libera o seu IP por três dias: autentica uma vez e tudo funciona. O Caddy puro não tem sessões - seria preciso tinyauth ou Authelia - e a expiração em três dias é uma ótima forma de se trancar para fora do próprio servidor.

O Cloudflare Tunnel continua na lista para o dia em que existir um domínio. Sem um, não é a ferramenta certa.

## A virada: Tailscale

O [Tailscale](https://tailscale.com) é uma VPN em malha construída sobre WireGuard, com plano gratuito, e não precisa de domínio nenhum:

- cada aparelho ganha um nome estável no seu tailnet (`motog8power`, `ryzen`, ...) via MagicDNS
- todas as portas do celular ficam acessíveis pelo endereço do tailnet - SSH, HTTP, DNS, a API do waxum
- um login por aparelho, sem portas abertas, sem gerenciar certificados
- funciona através de NAT e de mudanças de rede

É exatamente o modelo "loga uma vez e pronto" - só que implementado do jeito certo, por aparelho em vez de por IP.

## Rodando Tailscale num Android rooteado

O Android não é um sistema suportado pelo Tailscale, mas os binários Linux arm64 do `pkgs.tailscale.com` são estáticos e rodam bem no Termux:

- o daemon roda como root em `/data/adb/tailscale`, iniciado no boot por um script do Magisk
- login: `tailscale up` aceita uma auth key ou imprime uma URL de login; a key que tínhamos era de uso único e já havia sido consumida, então a URL resolveu (lição: gerar uma key reutilizável)
- `--accept-dns=false` mantém o AdGuard Home como única autoridade de DNS no celular

Uma manha do Android custou tempo: o daemon registrava `connect: network is unreachable` enquanto um shell comum acessava a internet. O Android mantém a rota padrão numa tabela de roteamento por rede e a seleciona por marca de socket - sockets de processos sem marca, como o `tailscaled`, nunca a enxergam. A correção é uma regra:

```sh
ip rule add pref 51 from all lookup wlan0
```

O script de boot a readiciona a cada inicialização.

## O daemon, o script de boot e as portas

A instalação inteira é um tarball arm64 estático do `pkgs.tailscale.com` descompactado em `/data/adb/tailscale`, com o estado e o socket de controle ao lado dos binários. O `tailscaled` roda como root com uma interface TUN de verdade:

```sh
tailscaled --tun=tailscale0 \
  --state=/data/adb/tailscale/tailscaled.state \
  --socket=/data/adb/tailscale/tailscaled.sock \
  --port=41641
```

O script de boot espera oito segundos até o Android subir a rede, inicia o daemon e readiciona a regra de roteamento. Oito segundos não é número mágico - é a paciência que fez a coisa sobreviver a um reboot. Depois o `tailscale up` roda com `--accept-dns=false` (para o AdGuard Home continuar sendo a única autoridade de DNS do celular) e `--ssh` (para o tailnet abrir o SSH do aparelho sem precisar de outra dança de chaves).

Com o celular no tailnet, todas as portas ficam acessíveis de qualquer outro aparelho dele: SSH na 22 e na 8022, Caddy na 80/443, AdGuard na 53 e na 3000, a API do waxum na 3451. Sem port forwarding, sem IP público, sem certificado para renovar na mão.

## O modelo de segurança

O Tailscale não é um túnel público: o celular só é alcançável por aparelhos logados no mesmo tailnet, cada um autenticado individualmente. É a ideia do "loga uma vez e pronto" do começo deste post, feita por aparelho em vez de por IP. O MagicDNS dá a cada máquina um nome estável, e o Tailscale pode emitir certificados HTTPS para os nomes `*.ts.net`, o que significa que o Caddy e o navegador concordam em TLS sem eu gerenciar uma CA em cada cliente.

Um aviso honesto da instalação: o SELinux reclama do Tailscale SSH. O `sshd` normal pelo endereço do tailnet funciona bem, então o aviso é ruído - mas está lá, e a documentação diz isso.


## Próximos passos

Tailscale nas outras máquinas, certificados HTTPS para os nomes `*.ts.net` via Tailscale e - se um dia aparecer um domínio - um Cloudflare Tunnel como porta de entrada pública. O servidor fica cada vez menos local e mais útil.

A versão curta está na página do projeto [HomeLab: servidor doméstico Moto G8 Power](projects-homelab-motog8power-pt.html).
