---
language: pt
stream: posts
title: "Meu Homelab Finalmente Me Diz Por Que Algo Quebrou"
slug: observabilidade-homelab-openobserve
date: 2027-01-01
translates: posts-openobserve-homelab-observability
extra:
  image: static/posts/openobserve-homelab-observability/command-center.png
  mermaid: true
tags: homelab, observability, openobserve, victoriametrics, opentelemetry, android, magisk, dashboards
description: Como coloquei logs, métricas e traces de todos os serviços do homelab em uma única instância do OpenObserve em um Moto G8 Power rooteado - e os quatro bugs que deixavam todo dashboard vazio.
---

Durante meses, a coisa mais útil que o meu homelab sabia me dizer era *que* algo tinha caído. Uma linha vermelha na lista de processos, uma mensagem no WhatsApp em hora ruim - e aí eu, entrando por SSH no celular, olhando um arquivo de log gigante para adivinhar qual dos vinte serviços tinha quebrado de verdade.

Esta semana isso mudou. Todo serviço do celular - e algumas máquinas da casa - agora manda seus logs, suas métricas e seus traces para uma única instância do **OpenObserve** rodando no próprio Moto G8 Power, o mesmo celular que serve meu DNS, DHCP e proxy reverso. São seis dashboards, um link público cada, todos embutidos no Glance. Eu abro o centro de comando do homelab em qualquer navegador e vejo taxa de erro por processo, disco por host e o endpoint HTTP mais lento sem abrir um único SSH.

![Dashboard Homelab Command Center: alvos no ar/fora, tráfego da LAN e memória por processo](/static/posts/openobserve-homelab-observability/command-center.png)

## De onde isso veio

O homelab mora nesse celular desde que saiu do DragonBoard - essa história está em [Do DragonBoard ao Moto G8 Power: Uma Nova Casa para o Homelab](posts-homelab-do-dragonboard-ao-motog8power.html), e a ficha sempre atualizada fica em [HomeLab: Servidor Residencial no Moto G8 Power](projects-homelab-motog8power-pt.html). Durante um tempo, a história de monitoramento foi um painel de métricas pequeno e muito `grep`. Funcionava, no sentido de que, se eu procurasse com força suficiente, descobria o que tinha acontecido.

Mas "se eu procurar com força suficiente" não é observabilidade. Eu queria os três sinais no mesmo lugar: **logs** que eu pudesse pesquisar, **métricas** que eu pudesse plotar e **traces** para ver o caminho de um pedido. E queria que isso respondesse a partir do celular, porque o celular é a máquina que nunca dorme.

## O pipeline

É assim que tudo roda hoje:

```mermaid
flowchart LR
  subgraph Phone["Moto G8 Power (Magisk + process-compose)"]
    Apps["serviços do homelab<br/>caddy, waxum, dagu, webui, ..."]
    VMA["vmagent"]
    OTC["otelcol-host"]
    OO["OpenObserve"]
    GL["Glance"]
    Apps -- "/metrics (texto Prometheus)" --> VMA
    Apps -- "host metrics, arquivo de log, probes HTTP" --> OTC
    VMA -- "remote write" --> OO
    OTC -- "OTLP logs / métricas / traces" --> OO
    OO -- "dashboards + links públicos" --> GL
  end
  LAN["Ryzen, Asus, DragonBoard, MiBox"] -- "/metrics" --> VMA
```

Três peças, cada uma fazendo o que faz melhor:

- **vmagent** ([VictoriaMetrics](https://victoriametrics.com)) raspa cada endpoint Prometheus - dos serviços do celular e dos hosts da LAN - e manda por remote write para o OpenObserve. É minúsculo e guarda em disco quando o OpenObserve reinicia.
- **otelcol-host** é um [OpenTelemetry](https://opentelemetry.io) Collector mínimo que eu compilo com `ocb`: só os receivers `hostmetrics`, `filelog`, `httpcheck` e `otlp` - um binário de ~35 MB em vez do pacote contrib de ~280 MB. Ele lê o `process-compose.log`, sonda treze endpoints HTTP e aceita traces via OTLP.
- **OpenObserve** ([v1.3.0](https://openobserve.ai)) guarda tudo: a API de escrita Prometheus para métricas, OTLP para logs e traces, e um pipeline VRL que enriquece cada linha de log com request id, trace id, status HTTP e duração.

A vida de uma linha de log: um processo filho escreve JSON no `process-compose.log` → o Collector faz o parse e descarta as linhas da própria pilha de observabilidade (para não criar um loop) → OTLP para o OpenObserve → a função VRL `parse_homelab_logs` achata os campos do MDC → o stream `homelab_logs` → dashboards e alertas. Tudo no celular é gerenciado pelo [process-compose](https://github.com/F1bonacc1/process-compose), e toda a configuração é código no [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power).

## As brigas

Para uma mudança que terminou toda verde, isso deu um número absurdo de brigas pequenas. Quatro merecem ser contadas.

### 1. A web UI falava JSON, não Prometheus

A primeira config de scrape foi ingênua: apontar o vmagent para todo `/metrics` e pronto. Vinte minutos depois o log era uma parede vermelha:

```
cannot unmarshal Prometheus line "{\"errors_by_route\":{},...}"
```

O [process-compose-webui](projects-process-compose-webui-pt.html) servia contadores JSON em `/metrics` - uma API perfeitamente boa, só não algo que um raspador Prometheus engole. A saída preguiçosa seria apagar o alvo. Em vez disso, adicionei uma exposição em texto de verdade na webui (`/metrics/prometheus`): requisições e erros por rota, erros de upstream, uptime, CPU, heap, goroutines e informações de build. O JSON ficou por compatibilidade, e o vmagent ganhou o que precisava. `up{job="process-compose-webui"}` agora é 1.

### 2. O otelcol estava cortando linhas no meio

Aí o `otelcol-host` começou a logar `Failed to process entry` a cada poucos segundos. Meu primeiro palpite - "o parser JSON está engasgando com o log" - estava errado: 99.999 de 100.000 linhas completas eram JSON válido (verifiquei com o próprio decoder do Go). O culpado era o **force flush** de 500 ms do receiver filelog: quando o process-compose escreve uma linha longa em pedaços, o receiver descarrega o pedaço como se fosse uma entrada, e o resto vira outro fragmento. O process-compose sempre termina as linhas com quebra de linha, então desliguei o flush (`force_flush_period: 0`) e os erros de parser e as entradas-lixo pararam.

Esse ajuste também está no [`3fed73d`](https://github.com/rodvieirasilva/setup-motog8power/commit/3fed73d).

### 3. O dashboard estava vazio - três bugs diferentes com a mesma máscara

![Dashboard Logs, Traces & HTTP Uptime: linhas de log, contagem de erros, spans de trace e volume de log por processo](/static/posts/openobserve-homelab-observability/logs-traces.png)

Dashboard vazio não é diagnóstico. O meu tinha três causas separadas:

- **Painéis SQL sem metadados de coluna.** O dashboard público repassa o resultado do SQL sem alterar nada, mas o renderizador monta as colunas a partir do `fields.x/y` de cada painel. Meus painéis com SQL customizado estavam com isso vazio, então os cartões de métrica mostravam `0` e as tabelas renderizavam linhas sem célula. Preencher itens `{label, column, alias}` para cada consulta resolveu ([`a7172dc`](https://github.com/rodvieirasilva/setup-motog8power/commit/a7172dc)).
- **Variáveis congeladas em `.*`.** Num primeiro momento eu concluí que links públicos nunca substituem variáveis. Errado. O OpenObserve *substitui* sim - mas dentro de `=~"..."` o valor é escapado como regex, a menos que seja um valor real de opção. O script de sync congelava toda variável em `.*`, que virava um `\.\*` literal e não casava com nada. Agora ele resolve os valores reais de cada variável e os mescla no link ([`539068b`](https://github.com/rodvieirasilva/setup-motog8power/commit/539068b)).
- **Um `SELECT` que nunca filtrava.** Depois de adicionar uma variável Process ao dashboard de logs, o `WHERE process IN ($process)` também precisava da lista de valores congelados - o mesmo mecanismo, mais um lugar para acertar ([`1256170`](https://github.com/rodvieirasilva/setup-motog8power/commit/1256170)).

A lição que eu insisto em reaprender: quando a UI mostra nada, teste as camadas separadamente - dados, payload, renderizador - antes de concluir qualquer coisa.

### 4. Observabilidade não pode comer o celular

Com tudo ligado, o log do process-compose crescia ~14 MB/h - a maior parte stack traces de Go dos erros de parser e o próprio barulho INFO do OpenObserve. Depois dos ajustes são ~5 MB/h, o arquivo é rotacionado diariamente por uma tarefa do [Dagu](https://github.com/dagu-org/dagu) e a cópia duplicada no stdout não é mais escrita ([`bb239e4`](https://github.com/rodvieirasilva/setup-motog8power/commit/bb239e4)). O celular segue com 12 GB livres em `/data`, e o OpenObserve guarda 14 dias de dados dentro de um orçamento de 20% da memória.

## Como está agora

O próprio OpenObserve, no celular: disco, orçamento de memória, streams, taxa de ingestão - tudo visível no dashboard OpenObserve & Phone Internals:

![OpenObserve & Phone Internals: disco usado, orçamento de memória, streams, taxa de ingestão](/static/posts/openobserve-homelab-observability/openobserve-phone.png)

E porque disco de homelab mente para você, todo volume de todo host num lugar só:

![Homelab Hosts & Storage: uso e espaço livre por volume](/static/posts/openobserve-homelab-observability/hosts-storage.png)

Os seis dashboards - Command Center, Caddy, Apps, internos do OpenObserve, Hosts & Storage e Logs/Traces/Uptime - são arquivos JSON no repositório, sincronizados para o celular por um script. Cada um tem um link público com valores congelados, para o [Glance](https://github.com/glanceapp/glance) embutir sem login. A mesma pilha também manda alertas no WhatsApp para falha de scrape de serviço, falha de uptime HTTP, espaço em disco, memória e picos de erro.

## O que aprendi

- **Documentação antes de conclusão.** Eu tinha certeza de que dashboards públicos ignoravam variáveis; a documentação dizia o contrário, e o código-fonte mostrou por que meu teste mentiu. Uma chamada de API com um valor concreto teria economizado uma hora.
- **"Vazio" tem muitos pais.** Três bugs sem relação produziram o mesmo sintoma.
- **Logging é produto, não subproduto.** Force flush, rotação, duplicação e excesso de nível precisaram de decisões próprias.
- **Um celular aguenta a pilha de observabilidade inteira** se você escolher peças leves: vmagent para raspar, um Collector mínimo para host/log/trace, OpenObserve para o resto.

## O que vem depois

O painel de métricas leve antigo está de saída - o OpenObserve já cobre o que ele fazia, e eu quero uma história de monitoramento só, não duas. Em seguida: drilldown das tabelas do dashboard para o explorador de logs, mais algumas regras de alerta e, talvez um dia, o trace do meu próprio pedido atravessando o Caddy.

Tudo vive no [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power), e o celular onde roda está catalogado em [HomeLab: Servidor Residencial no Moto G8 Power](projects-homelab-motog8power-pt.html). Se você roda homelab num celular, roube a ideia - ela escala para baixo surpreendentemente bem.
