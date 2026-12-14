---
language: pt
stream: posts
title: "Como Meu Celular Aprendeu a Checar as Próprias Atualizações"
slug: phone-status-checador-de-atualizacoes
date: 2026-12-12
translates: posts-phone-status-update-checker
tags: go, android, homelab, cli, github-releases, open-source
description: A história do phone-status - de um script de estatísticas escondido no repositório do homelab a uma CLI em Go que se atualiza sozinha - incluindo o dia em que o checador de atualizações silenciosamente não sabia de nada, e a decisão de tornar a fonte das releases configurável.
---

O widget de Updates do meu dashboard dizia "up to date". Cada app abaixo dele dizia `unknown`. É a pior frase que uma ferramenta de monitoramento pode escrever, e o meu próprio phone-status tinha acabado de escrevê-la.

Esta é a história desse binário: de onde veio, o que faz, e como acabei redesenhando justamente a parte que busca as releases.

## De onde veio

Meu [homelab roda num Moto G8 Power rooteado](posts-homelab-do-dragonboard-ao-motog8power.html) - DNS, DHCP, Caddy, SSH e alguns serviços de mensageria num celular cuja bateria é o no-break. Um dashboard ([Glance](https://github.com/glanceapp/glance)) mostra o estado dele, e widget de dashboard precisa de dados.

A primeira versão era um arquivo só: `scripts/phone/phone-stats.go`, morando dentro do repositório [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power), compilado na máquina e empurrado para o celular. Funcionou até parar de funcionar: o script queria testes, flags, um JSON em que os templates do Glance pudessem confiar e - o desejo que começou tudo - a capacidade de se atualizar sozinho, sem eu copiar binário por adb.

Então ele virou um projeto de verdade: [phone-status](https://github.com/rodvieirasilva/phone-status), uma CLI em Go com ciclo de release próprio. O repositório do homelab continua implantando - agora baixando uma release em vez de compilar o meu script.

## O que o binário faz

Um binário pequeno em Go, biblioteca padrão primeiro (a única dependência é um parser de TOML), com cinco funções:

- **`stats`** - bateria, CPU, load, memória, disco, Wi-Fi, uptime e um resumo de saúde, lidos de `/proc` e `/sys`. O sistema de arquivos fica atrás de uma interface, então os testes alimentam árvores `/proc` falsas em vez da máquina.
- **`services`** - sondagem TCP das portas configuradas, para o dashboard saber se o SSH ou o AdGuard está realmente escutando.
- **`updates`** - o checador de releases, assunto deste post.
- **`serve`** - o mesmo snapshot via HTTP em `/stats`, consumido pelo Glance. Os nomes dos campos JSON são contrato: os templates leem `battery.percent`, `cpu.temp`, `load.percent`, `updates.available_text`...
- **`update`** - auto-atualização a partir das releases do GitHub, com verificação SHA-256 e rename atômico.

![saída do phone-status stats](/static/posts/phone-status/stats.png)

A configuração se sobrepõe do jeito chato: flags vencem variáveis de ambiente, que vencem o arquivo TOML, que vence os padrões. `phone-status config --init` escreve cada opção com o padrão, e `phone-status config` imprime o que o processo realmente resolveu.

## Como o checador sabe que o Caddy está desatualizado

Cada check é uma receita pequena na config:

```toml
[[checks]]
name = "Caddy"
source = "github"
repo = "caddyserver/caddy"
command = ["/data/adb/caddy/caddy", "version"]
```

Duas perguntas precisam de resposta: *qual está instalado* e *qual é o mais novo*.

No lado do instalado, ou um `version_file` é lido (o Glance mantém um `VERSION` escrito na hora do build) ou um `command` roda - `caddy version` imprime `v2.11.9 h1:...`, e um parser extrai o primeiro token com cara de versão. Alguma ferramenta imprime `AdGuard Home, version v1.0.2`, outra imprime `31.1:MAGISK:R`; o parser aguenta todas.

No lado do mais novo, a API REST do GitHub responde `GET /repos/{owner}/{repo}/releases/latest`, e o `tag_name` é a última versão. Um `GITHUB_TOKEN` aumenta o limite de requisições quando setado - como variável de ambiente, nunca como flag, porque flags vazam no `ps`.

Depois as duas strings são comparadas numericamente, `2.11.9` contra `v2.11.9`, removendo o `v` e qualquer sufixo de pré-release. Se faltar qualquer lado, o estado é `unknown` - de propósito, em vez de adivinhar.

A auto-atualização reusa a mesma busca de release, escolhe o asset que casa com `{os}_{arch}`, baixa, confere contra o `_checksums.txt` da release e troca o binário em execução por um arquivo temporário mais um rename.

## O dia em que ele não sabia de nada

No celular, a tabela de updates estava assim:

![updates antes: todo latest é desconhecido](/static/posts/phone-status/updates-before.png)

Todo `CURRENT` estava certo. Todo `LATEST` era `?`. E a linha de resumo acima dizia "up to date", porque "available" só conta apps em estado `new` - uma tabela cheia de `unknown` contava como zero atualizações pendentes. O dashboard não mentia de propósito; ele simplesmente não tinha o que dizer e disse a coisa feliz.

A rede estava bem: `ping` alcançava o GitHub, `curl` devolvia HTTP 200 a partir do shell de root. Então era algo específico do Go. E a resposta estava nas minhas próprias anotações do homelab: no Android, o Go não encontra o store de certificados do sistema sozinho - os certificados ficam em `/system/etc/security/cacerts`, e o processo precisa de `SSL_CERT_DIR` apontando para lá. O AdGuard Home é iniciado com exatamente esse export (por isso os upstreams DNS-over-HTTPS dele funcionam), mas o script de boot que inicia o phone-status nunca setava isso. Toda chamada TLS falhava na verificação de certificado, toda busca de release dava erro, e todo check virava `unknown` sem alarde.

Com a variável setada:

![updates depois: versões e estados reais](/static/posts/phone-status/updates-after.png)

o telegram-mcp apareceu como `new`: 3.5.1 instalado, v3.5.18 disponível - e esse é um achado de verdade, não um exemplo.

A lição que generaliza: quando um check não alcança a fonte, ele tem que dizer isso alto. O resumo nunca deveria renderizar uma tabela de `unknown` como "up to date", e o script de boot do celular precisa do export de certificados. Um `?` silencioso é pior que um erro vermelho, porque você para de olhar para ele.

## Tornando a fonte configurável

A última mudança veio de uma limitação com a qual eu esbarrava direto: o checador assumia GitHub. `repo = "owner/name"` era obrigatório, e `GET /repos/.../releases/latest` era o único jeito de perguntar "qual é a última versão?". Mas nem todo serviço publica no GitHub - alguns têm site, feed de distro, um endpoint JSON próprio.

Então a busca virou uma fonte nomeada:

```toml
[[checks]]
name = "Glance"
source = "github"
repo = "glanceapp/glance"
version_file = "/data/adb/glance/VERSION"

[update]
source = "github"
repo = "rodvieirasilva/phone-status"
```

No código, um `Getter` resolve a última release de um check, e uma função decide pela fonte:

```go
func LatestOf(ctx context.Context, getter Getter, check config.Check) (Release, error) {
	switch check.Source {
	case "", config.SourceGitHub:
		return getter.LatestFor(ctx, check)
	default:
		return Release{}, fmt.Errorf("unknown update source %q", check.Source)
	}
}
```

Fonte vazia significa GitHub (config antiga continua funcionando), e fonte desconhecida é erro, não fallback silencioso. A validação agora reclama por check quando a fonte está vazia, e o `[update]` também quando a checagem está habilitada. O auto-updater tem o mesmo campo `Source` e recusa qualquer coisa que não conhece.

Por enquanto `github` continua sendo a única implementação - mas adicionar outra é uma constante nova, um getter e um `case`. Sem mudar o formato da config, sem renomear campo de JSON. Esse é o ponto inteiro: o mecanismo existe antes da segunda fonte.

## O que aprendi

- Um monitor que não consegue checar precisa dizer isso. `unknown` renderizado como "up to date" é bug, mesmo quando o código está tecnicamente correto.
- Android é um Linux com opiniões: store de certificados, tabelas de roteamento e armazenamento criptografado têm manhas que valem anotar. A linha do `SSL_CERT_DIR` custou uma tarde; a anotação já existia no repositório.
- Comparar versões é fácil de acertar quase: comparação numérica por segmento vence comparação de string (`2.10.0` vs `2.9.0`), e lado ausente tem que ser `unknown`, nunca "atualizável".
- Nomes estáveis de campo JSON são uma feature. Templates do Glance leem caminhos como `updates.apps[].state`; renomear um campo quebraria o dashboard em silêncio.

## Próximos passos

Corrigir o texto do resumo e o script de boot do celular, e depois adicionar uma segunda fonte - provavelmente um endpoint HTTP simples devolvendo JSON - para que a próxima ferramenta que não mora no GitHub também possa ser acompanhada. O sonho de longo prazo é o celular dizer o que está desatualizado *e* atualizar, que é o que o endpoint `/update` sem autenticação na LAN já começa a fazer.

A versão curta deste projeto está na [página do projeto phone-status](projects-phone-status-pt.html), e o homelab que ele vigia está em [HomeLab: Moto G8 Power home server](projects-homelab-motog8power-pt.html).
