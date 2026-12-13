---
language: pt
stream: posts
title: "Escrevendo um Widget para a Barra do Omarchy: Temperatura e Ventoinha em QML"
slug: plugin-omarchy-barra-asus-fan
date: 2026-12-13
translates: posts-omarchy-bar-plugin-asus-fan
extra:
  image: static/posts/covers/posts-plugin-omarchy-barra-asus-fan.png
tags: omarchy, quickshell, qml, asus, linux
description: Como o widget omarchy-asus-fan lê os sensores do hwmon, alterna a ventoinha do ASUS entre velocidade máxima e automático da BIOS e fica do lado certo da fronteira de privilégio - um tour curto por escrever para a barra do Omarchy.
---

A barra do Omarchy é o Quickshell: um shell em QML onde cada widget é um componente QML pequeno com um manifest. Meu ASUS K501UX tem um i7 que esquenta e uma ventoinha que a BIOS controla de forma conservadora, então escrevi o **omarchy-asus-fan** - um widget de barra que mostra temperatura da CPU e RPM da ventoinha, e alterna entre automático da BIOS e velocidade máxima com um clique.

É um plugin pequeno, mas é um exemplo completo do gênero: ler sensores do kernel, cruzar a fronteira de privilégio do jeito certo e desenhar um widget legível num relance.

## Lendo os Sensores

O Linux expõe sensores de hardware por `/sys/class/hwmon/hwmon*/`. A parte chata é que os números não são estáveis - `hwmon0` num boot vira `hwmon3` no seguinte -, então você procura pelo arquivo `name`, não pelo caminho:

- `coretemp` (Intel) ou `k10temp` (AMD) - a temperatura da CPU fica em `temp1_input`, em miligraus
- `asus` - o driver de notebook da ASUS (`asus-nb-wmi`) expõe `fan1_input` (RPM) e `pwm1_enable` (0 = velocidade máxima, 2 = automático da BIOS)

O widget roda um comando bash pequeno a cada dois segundos, interpreta a saída separada por pipes de volta no QML e guarda as leituras em propriedades. Dois segundos é um compromisso deliberado: rápido o bastante para parecer ao vivo, lento o bastante para ser invisível na lista de processos.

## A Fronteira de Privilégio

Escrever em `pwm1_enable` exige root - mas o widget não deveria exigir. A resposta certa é uma regra udev que dá ao grupo `wheel` acesso de escrita àquele único arquivo:

```
# /etc/udev/rules.d/99-asus-fan-pwm.rules
ACTION=="add|change", SUBSYSTEM=="hwmon", DRIVERS=="asus-nb-wmi", RUN+="/bin/sh -c 'chgrp wheel /sys$devpath/pwm1_enable && chmod 664 /sys$devpath/pwm1_enable'"
```

O plugin não instala nada privilegiado sozinho; ele só documenta a regra. Depois disso, clicar no widget escreve `0` ou `2` no arquivo como o seu usuário. Sem sudo, sem prompt de senha, sem helper setuid - o modelo de permissão do próprio kernel, restrito a um atributo.

(É a mesma disciplina da instalação do PhoneCam: privilégio é configuração de sistema feita uma vez, nunca imposto de runtime.)

## Desenhando para um Relance

Um widget de barra tem uns 60 pixels de largura, então toda escolha é sobre o que cortar:

- **O visor é `MAX · 72°C` ou `1.2k · 61°C`** - estado da ventoinha primeiro, porque é o que muda, depois a temperatura.
- **A cor codifica urgência:** cor normal abaixo de 70°C, laranja aos 70°C, vermelho quando a ventoinha está no máximo ou a CPU passa de 85°C.
- **O tooltip carrega o detalhe:** modo, RPM exato, temperatura e o que o clique vai fazer.
- **Um clique alterna**, e a cor do ícone anima em 180 ms para a mudança ser visível sem ser barulhenta.

O plugin nunca mexe no `powerprofilesctl` - modo da ventoinha e perfil de energia são assuntos diferentes, e um widget que muda os dois em silêncio seria um mau vizinho.

## Instalando

O Omarchy tem um fluxo de plugins embutido:

```bash
omarchy plugin add https://github.com/rodvieirasilva/omarchy-asus-fan --enable
omarchy bar put rvs.asus-fan --before omarchy.power
```

O manifest nomeia o widget como `rvs.asus-fan`, e o `bar put` o coloca na barra ao lado do widget de energia. O repositório também tem CI para varredura de segredos e um `.mise.toml` para as ferramentas - plugin continua sendo projeto e merece as mesmas barreiras.

## O Que Eu Aprendi

- **hwmon é um sistema de arquivos, não uma API.** Procure os dispositivos pelo nome e aceite que nada fica onde você deixou.
- **Privilégio pertence ao udev, não ao app.** Uma regra restrita vale mais que um prompt de senha a cada clique.
- **Widget de barra é exercício de design.** Se o número não é legível em meio segundo, ele não pertence à barra.
- **O modelo de plugins do Omarchy é agradável.** Clone um widget nativo, mude o nome no manifest, mantenha sua cópia no espaço do usuário e deixe o `omarchy` atualizar o resto.

O plugin está na [página do omarchy-asus-fan](projects-omarchy-asus-fan-pt.html), e combina com o resto da configuração do notebook no [setup-asus](https://github.com/rodvieirasilva/setup-asus).

## Páginas Relacionadas

- Projeto: [omarchy-asus-fan](projects-omarchy-asus-fan-pt.html)
- A configuração completa do notebook: [Personalizando Cada Tela no Omarchy 4.6](posts-omarchy-4-6-personalizando-cada-tela.html)
- [Meu currículo](resume-pt.html)
