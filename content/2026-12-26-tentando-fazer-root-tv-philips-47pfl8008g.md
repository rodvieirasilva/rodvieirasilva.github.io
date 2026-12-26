---
language: pt
stream: posts
title: "Cinco Tomadas, 375 Chaves AES e Zero Root: A Saga Tentando Hackear Minha TV Philips 2013"
slug: tentando-fazer-root-tv-philips-47pfl8008g
date: 2026-12-26
translates: posts-trying-to-root-philips-47pfl8008g-tv
extra:
  image: static/posts/trying-to-root-philips-47pfl8008g-tv/uart-wiring.png
  mermaid: true
tags: philips-tv, smart-tv, reverse-engineering, dhcp, busybox, uart, adguard-home, homelab
description: Um dia inteiro tentando conseguir shell root numa Philips 47PFL8008G/78 (NetTV 2013) — firmware OPLF criptografado, servidor DHCP no celular do homelab, 520 testes no BusyBox, dumps da EEPROM pelo SAM e a quarentena DNS que realmente funcionou.
---

Cinco vezes eu levantei da cadeira, fui até a sala, puxei uma TV de 47 polegadas da tomada, contei até dez e liguei de volta. Do outro lado do cômodo, o celular do meu homelab se passava pelo servidor DHCP da rede, entregando um lease sob medida a cada sessenta segundos enquanto minha máquina esperava um único hit HTTP ou a morte do processo `udhcpc`. A TV aceitou cada ACK envenenado com toda educação — e executou **absolutamente nada**.

Foi assim que passei um dia inteiro tentando abrir um shell na minha **Philips 47PFL8008G/78** de 2013 (chassi `L12M3.1L LA`). Saí com zero root, um respeito novo pela engenharia de firmware embarcado de 2014, um guia completo de ligação UART, uma quarentena DNS que calou os SDKs de anúncio da TV e um repositório organizado em [setup-philipstv](projects-setup-philipstv-pt.html).

## De onde isso veio

Naquela mesma semana eu já tinha domado o resto da sala. O cérebro do homelab rodava num celular rooteado em [setup-motog8power](projects-homelab-motog8power-pt.html) ([Do DragonBoard ao Moto G8 Power](posts-homelab-do-dragonboard-ao-motog8power.html)), a música da sala vinha do [rj-home-skill](projects-rj-home-skill-pt.html) ([artigo da skill Alexa](posts-alexa-musica-youtube-homelab-rust.html)), e a caixinha Android TV ligada na própria TV tinha acabado de passar por um debloat completo e ganhar um launcher em Java em [setup-mibox4](projects-setup-mibox4-pt.html) ([artigo do Mi Box 4 e Launcher RJ](posts-mibox4-debloat-tuning-launcher-rj.html)).

Só a televisão continuava uma caixa-preta.

O primeiro reconhecimento a partir da estação [setup-asus](projects-setup-asus-pt.html) ([`2b48ef2`](https://github.com/rodvieirasilva/setup-philipstv/commit/2b48ef2727e781f8f180f1de05dea0f187dd6a2e)) deixou o cenário claro: ela não roda Android TV, e sim a plataforma proprietária NetTV Linux da Philips sobre um SoC MediaTek `MT5396`, no firmware `L12M31L_003.010.005.001`. A porta `1925` expõe a antiga API REST JointSpace **v1** (`/1/system`, `/1/audio/volume`, `/1/sources`), enquanto toda rota v6 devolve `403 Forbidden`. A porta `2323` fala um protocolo binário sem documentação. A placa de rede continua respondendo ping em standby, mas pacotes mágicos de Wake-on-LAN não acordam o aparelho.

Claro que a curiosidade falou mais alto: *é Linux, né? Quão difícil pode ser ler `/etc` e ver o que roda lá dentro?*

## Ato 1: O contêiner de firmware que quase encheu meu disco

Minha primeira aposta foi análise estática: baixar o firmware oficial, desempacotar o sistema de arquivos raiz e ler os scripts de inicialização.

O antigo CDN `download.p4c.philips.com` hoje morre com erro Cloudflare `530`, e a versão `003.010.005.001` que roda na TV saiu só via OTA e nunca foi publicada em lugar nenhum. Depois de garimpar fóruns técnicos e um arquivo antigo truncado (`47pfl8008g_78_fus_brp_rom.zip`), encontrei o pacote público mais recente do chassi: `L12M3.1L LA_V003.010_2014-10-01` (`Autorun.upg`, versão `003.010.000.001`). Como o UPG completo faltava na biblioteca do EletrônicaBR, aproveitei para subir uma cópia lá também, evitando que o próximo técnico bata no mesmo CDN morto.

Na empolgação, adicionei o [`MajorTomSec/UPG_Tools`](https://github.com/MajorTomSec/UPG_Tools) como submódulo, compilei o `UPG_extract` e apontei para o `Autorun.upg`.

Péssima ideia. O `UPG_Tools` espera o contêiner mais novo (**`NFWB`**). Minha TV de 2014 usa o formato antigo **`OPLF`** (`"2K12 OPLF Engament 6000"` — com o erro de digitação da própria Philips em *Engagement*). Lendo o cabeçalho errado, o `UPG_extract` anunciou **`544.501.349 arquivos encontrados`** e começou a despejar lixo em `.build/` até eu matar o processo.

Parti para o [`johncarmack1984/unixtract`](https://github.com/johncarmack1984/unixtract), que decodificou o cabeçalho externo `0x90` da MediaTek sem esforço e listou as **19 partições**: `ixml`, `kern` (`2,4 MB`), `root` (`46,1 MB`), `3rdp` (`85,6 MB`), `load`, `nvrm`, `edid`, `uenv` e companhia. Todas as partições não vazias vieram marcadas como `[ENCRYPTED]`.

Uma checagem estrutural revelou o detalhe decisivo: todas as 13 partições com conteúdo compartilhavam exatamente o mesmo primeiro bloco cifrado (o subcabeçalho `reserved mtk inc`), provando uma única chave AES-128 para o modelo inteiro. Testei todos os **375 pares chave/IV** do banco `keys.ukf` do `unixtract` — incluindo `Philips 2012/2013` e `TPV_MTK2K14PLF_EU1` — além de hashes derivados do nome do modelo e do chassi. Zero acertos.

Vasculhando a famosa thread do XDA *"Rooting MediaTek Based Linux Smart TV"* (`t/3150281`), o Discord do OpenLGTV e grupos de hardware no Telegram, a ficha caiu: a chave AES (`*_UPG_AES_Prod.key`) só existe **dentro da própria TV**. Para descriptografar o firmware, você precisa de shell na TV antes.

## Ato 2: Transformando o celular do homelab num servidor DHCP temporário

Aquela mesma thread do XDA trazia uma pista irresistível. Pesquisadores em TVs Philips MediaTek de 2014 (`QN141E`) haviam conseguido o primeiro shell root pela rede local explorando a **CVE-2011-2716** — uma falha clássica do `udhcpc` do BusyBox, que exporta opções DHCP cruas (`domain`, `hostname`, `nisdomain`, `tftp`) direto para as variáveis de ambiente do script do cliente sem sanitização.

Eu já controlava o servidor DHCP da casa no [setup-motog8power](projects-homelab-motog8power-pt.html). Para não derrubar a rede inteira da família, escrevi um servidor DHCP mínimo em Python filtrado por MAC (`scripts/exploit-dhcp/dhcp_inject.py`), um listener HTTP/TCP (`listener.py`) e um orquestrador (`tv-dhcp-test.sh`) que fazia backup do `AdGuardHome.yaml`, pausava o DHCP do AdGuard, respondia **somente** ao MAC da TV e restaurava tudo ao rodar `stop`.

```mermaid
flowchart LR
  TV["TV Philips<br/>udhcp 1.15.3"] <-->|"DISCOVER / OFFER<br/>REQUEST / ACK (:67)"| PH["Moto G8 Power<br/>dhcp_inject.py"]
  TV -. "nenhum retorno" .-> WS["Workstation<br/>listener.py (:8088/:2325)"]
  WS -->|"Orquestração SSH"| PH
```

Quando o primeiro pacote `DISCOVER` real apareceu no log do celular, o coração acelerou:

```text
client options from 02:00:00:00:00:01: vendor=udhcp 1.15.3; maxsize=576; prl=0103060c0f1c2a
DISCOVER from TV -> OFFER 192.0.2.10, vectors [15, 12], 484B (client max 576)
REQUEST  from TV -> ACK   192.0.2.10, vectors [15, 12], 484B (client max 576)
```

*`udhcp 1.15.3`!* O BusyBox `1.15.3` é de 2010 — **cinco versões anteriores** ao BusyBox `1.20.0`, quando a função `good_hostname()` finalmente corrigiu a CVE-2011-2716.

Achei que já estava no papo. E então... silêncio total.

Nas duas horas seguintes, tentei rodada atrás de rodada:

- Primeiro o payload clássico do XDA `() { ignored;}; ...` subindo `telnetd` e `busybox wget`. Nada.
- Depois reduzi o lease para `120` segundos para a TV renovar automaticamente a cada `60` segundos sem eu precisar correr até a tomada.
- Depois troquei para substituição de comando `$(...)`, quebras de linha, atraso com `sleep 30` (caso o script rodasse antes de a interface subir) e três callbacks independentes (`wget` HTTP, `nc` TCP e consulta DNS).
- Por fim, um oráculo só com comando interno do shell: `kill -9 $PPID`. Se *qualquer* comando rodasse — mesmo sem `wget`, sem `nc` e sem rota — matar o `udhcpc` faria as renovações de 60 segundos pararem na hora.

As renovações nunca pararam. A cada sessenta segundos, com precisão suíça, a TV pedia o lease, aceitava nosso payload nas opções `15`, `12`, `40` e `66`, e seguia passando programação como se nada tivesse acontecido.

## Ato 3: Autópsia forense em cinco camadas

A essa altura eu já desconfiava de algum bug bobo de empacotamento no meu servidor DHCP em Python. Em vez de continuar chutando sintaxe no escuro, abri uma segunda sessão para auditar cada camada — da RFC 2132 até o shell ([`e8e546a`](https://github.com/rodvieirasilva/setup-philipstv/commit/e8e546a607df234d5af489f3157c58d322a1a063)):

```mermaid
flowchart TD
  A["Camada A: Codificação RFC 2132<br/>PROVADA OK (6/6 válidos, <=576B)"] --> B["Camada B: Cliente udhcp 1.15.3<br/>PRL e opção 57 idênticos ao original"]
  B --> C["Camada C: Script de evento da TV<br/>BLOQUEADA (rootfs OPLF cifrado)"]
  C --> D["Camada D: Matriz BusyBox 1.15.3 ash<br/>PROVADO: $(...) roda em 12/12 eval"]
  D --> E["Camada E: Comparação histórica<br/>Vetor do XDA era Shellshock + fix na 003.007"]
```

1. **Camada A (Protocolo):** escrevi o `decode_dhcp.py` para desmontar e validar cada offset TLV, tamanho e marcador `END` contra a RFC 2132. Todos os pacotes `OFFER` e `ACK` gerados passaram sem um único erro dentro do limite de 576 bytes do cliente. (De quebra, descobri que um payload de 192 bytes só cabe na opção `15` com limite de 576 bytes, enquanto payloads de 69 bytes entram nas quatro opções `15/12/40/66` — e nossas rodadas de 69 bytes tinham chegado inteiras.)
2. **Camada B (Cliente DHCP):** baixando o código-fonte original do BusyBox `1.15.3`, `1.17.1` e `1.20.0`, a assinatura bateu exatamente: banner `udhcp 1.15.3`, lista padrão `OPTION_REQ` `1,3,6,12,15,28,42` e opção `57 = 576` apenas no `DISCOVER`. No `1.15.3` original, `OPTION_STRING` é copiado cru com `memcpy`.
3. **Camada D (BusyBox `1.15.3` `ash` de verdade):** ajustei duas regras antigas de Makefile, compilei o próprio **BusyBox `1.15.3` `ash`** do zero e rodei o `shell_harness.sh` em **520 combinações** (2 shells × 4 variáveis × 13 construções com `eval`/`sh -c` × 5 formatos de payload):

| Formato do payload | Onde executou (Bash 5.x e BusyBox `1.15.3` `ash`) |
| :--- | :--- |
| `$(cmd)` | **Todas** as construções de `eval` / `sh -c` testadas (12/12, com ou sem aspas) |
| `` `cmd` `` | 12/12 construções |
| Quebra de linha + `cmd` | 10/12 construções |
| `; cmd` | 8/12 construções |
| `() { ignored;}; cmd` | Só `eval "<palavra> $var"` (2/12 construções) |

4. **Camada E (A virada):** relendo a página 11 da thread no XDA, tudo se encaixou. O payload original `() { ignored;};` era na verdade o clássico **Shellshock (`CVE-2014-6271`)** de importação de função no `bash`! O próprio autor no XDA comentou que versões mais novas pararam de funcionar *"mesmo com o binário do udhcpc e o script idênticos"* — o que bate perfeitamente com um `bash` corrigido (ou `ash`, que nunca importa funções do ambiente). Além disso, o PDF oficial de histórico de software do chassi (`32pfl3508g_78_fhi_aen.pdf`) trazia uma linha discreta de **`"Security issue"`** corrigida na versão `L12M31L_003.007.000.001` (abril de 2014) — bem antes da `003.010.005.001` da minha TV.

**Veredito:** a entrega dos pacotes funcionou 100%, e o cliente *parecia* o BusyBox de 2010, mas o script de evento da TV não passa os valores por `eval` (ou a Philips portou o `good_hostname()` para dentro da `003.007`). Insistir em mais malabarismos de sintaxe seria pura perda de tempo.

## Ato 4: O menu de serviço SAM e a surpresa do dump "criptografado"

Ainda restava uma cartada sem abrir o gabinete. O manual de serviço do chassi L12M3.1L LA (código `3122 785 19511`) descreve o modo de alinhamento (**SAM**), capaz de copiar a EEPROM NVM, o EDID e a lista de canais direto para um pendrive FAT32. E se a chave AES do UPG estivesse guardada naqueles 8 KB da NVM?

Até entrar no SAM rendeu cena cômica: a sequência no controle remoto é **`062596` + `INFO`**, o que funciona muito bem até o sintonizador interpretar `062` como um canal de 3 dígitos! Trocar primeiro para uma entrada HDMI (onde os números não mudam de canal) resolveu na hora. Formatei o pendrive em FAT32 com MBR/LBA, pluguei dentro do SAM e puxei quatro arquivos da pasta `/Repair`: `L12M31L_NVM_T2U.BIN` (`8 KB`), `L12M31L_EDID_T2U.BIN` (`2,5 KB`), `L12M31L_CHTB_T2U.BIN` (`256 KB`) e um `Readable.txt`.

Num primeiro olhar, a lista de canais parecia puro ruído de alta entropia — cheguei a achar que a Philips tinha criptografado até os dumps de serviço. Uma terceira sessão de análise mostrou exatamente o contrário:

- **NVM (`8.192 B`)** é uma imagem EEPROM em texto aberto: assinatura `LT2K13`, a tabela inteira de modelos do chassi, part numbers 12NC das placas, idioma `por`/`BRA`, dados antigos de rede e até o rótulo `MIBOX4` que eu dei para a porta HDMI lá no offset `0x1fc0`.
- **EDID (`2.560 B`)** são 10 slots padrão VESA EDID+CTA (`edid-decode` lê sem um único erro).
- **Lista de canais (`262.144 B`)** traz tags legíveis (`cl_Zip`) seguidas de **streams `DEFLATE` puros** (`zlib.decompressobj(-15)`), descompactando limpinho nos 71 canais digitais abertos de São Paulo (`TV Globo`, `TV Record`, `TV SBT`, `Jovem Pan News`...).

Ótima notícia para backup — péssima notícia para descriptografar o firmware. Vasculhar todos os 8 KB da NVM (testando 367 chaves públicas, janelas de entropia e cada fatia deslizante de 32 bytes como chave+IV contra o `Autorun.upg`) deu em nada. A chave do firmware mora na NAND/bootloader, não na EEPROM.

## Ato 5: O que realmente funcionou — quarentena DNS e guia UART pronto

No fim do dia aceitei o fato sem romantismo: conseguir shell nessa TV sem uma falha de rede significa ligar um **conversor USB-UART de 3,3 V** no **Conector 9**.

A boa surpresa do manual de serviço é que **nem precisa abrir a TV**. O Conector 9 (Pino 1 `GND`, Pino 2 `UART_TX`, Pino 3 `UART_RX`) fica exposto no painel traseiro logo ao lado da entrada Ethernet:

![Vista traseira da Philips 47PFL8008G/78 destacando o Conector 9 ao lado do RJ45](/static/posts/trying-to-root-philips-47pfl8008g-tv/uart-tv-rear-annotated.png)

![Diagrama de ligação UART e checagem de pinos com multímetro para a Philips 47PFL8008G/78](/static/posts/trying-to-root-philips-47pfl8008g-tv/uart-wiring.png)

Como a TV fica longe da minha mesa, passar metros de fio TTL solto não rola — o caminho certo é uma extensão USB ativa com o adaptador perto da TV, ou uma plaquinha Linux (até meu antigo DragonBoard 410c com um adaptador USB-UART na USB, **nunca** no barramento de expansão de 1,8 V!) rodando `ser2net` pela rede local. Lista de compras, medição com multímetro e comandos de captura somente leitura ficaram prontos em `docs/uart-access.md` para quando eu animar de comprar o cabo.

Enquanto isso, eu ainda queria cortar a falação da TV para fora da rede. Fui ver o que ela realmente acessava em 200 MB do `querylog.json` do [AdGuard Home](https://adguard.com/en/adguard-home/overview.html) no [setup-motog8power](projects-homelab-motog8power-pt.html):

| Domínio | Consultas (janela de 2 dias) | Finalidade |
| :--- | ---: | :--- |
| `deviceportal.nettvservices.com` | 66 | Portal NetTV |
| `authorize.nettvservices.com` | 44 | Autorização NetTV |
| `time-a.timefreq.bldrdoc.gov` | 23 | Sincronismo de relógio NIST (ignora opção DHCP 42!) |
| `certs.opera.com` | 23 | Validação de certificados do navegador Opera |
| `*.zeasn.tv` (`epg`, `cdnipepg`, `cache`, `adsdk`, `tou`, `nettv`) | 9 | EPG e SDK de anúncios da NetTV |
| `imasdk.googleapis.com` / `www.mediatek.com` / `xml.opera.com` | 3 | Anúncios Google IMA e telemetria |

Se eu não podia desinstalar os apps de dentro da TV, podia ao menos colocá-la em quarentena no DNS. Validei a sintaxe `$client=` do AdGuard Home numa instância descartável dentro de um namespace de rede isolado (`unshare -rn`) com consultas DNS reais e coloquei a política declarativa como código no [setup-motog8power](projects-homelab-motog8power-pt.html) (`dns-client-filters.conf` + `client_filters.py`):

```text
client philips-tv 192.0.2.10
rule philips-tv ||*^
rule philips-tv @@||lan^
rule philips-tv @@||home.arpa^
rule philips-tv @@||local^
```

Qualquer domínio externo de anúncio ou NetTV volta como `0.0.0.0`, os nomes internos do homelab continuam resolvendo, o JointSpace `:1925` segue respondendo na rede local e todos os outros aparelhos da casa passam intactos. (Isolamento real de WAN ainda pede regra de firewall no roteador contra IPs literais, o que deixei anotado junto.)

Por último, antes de publicar o [setup-philipstv](projects-setup-philipstv-pt.html), passei os checklists de Bash e higiene de disco do [ai-utils](projects-ai-utils-pt.html) ([artigo sobre os checklists](posts-ai-utils-checklists-de-engenharia.html)) no repositório inteiro ([`fcb6400`](https://github.com/rodvieirasilva/setup-philipstv/commit/fcb640018f97c57e05296480e1368c233c701d81)): limpei um `.crdownload` de 139 MB que tinha escapado num commit local antes do primeiro push, mascarei todo IP real, MAC e código de produção, adicionei testes E2E em Bats com servidor JointSpace simulado mais testes Python de DHCP/listener, e fechei tudo no `mise run check` e no GitHub Actions.

## O que aprendi

1. **Um banner vulnerável não garante caminho explorável.** Ver `udhcp 1.15.3` dá aquela sensação de vitória instantânea, até você provar que o pacote chegou inteiro e perceber que o script do fabricante simplesmente não chama `eval`.
2. **Teste suas hipóteses antes de culpar o alvo.** Escrever o `decode_dhcp.py` e compilar o BusyBox `1.15.3` `ash` levou 20 minutos e economizou horas de chutes cegos de sintaxe.
3. **"Alta entropia" nem sempre é criptografia.** Testar `DEFLATE` puro (`zlib.decompressobj(-15)`) transformou um binário assustador (`CHTB`) em 71 canais brasileiros legíveis.
4. **Mesmo uma tentativa "frustrada" de root gera bons frutos.** Não saí com shell, mas fiquei com backups íntegros de NVM/EDID, scripts testados para JointSpace, a TV calada no DNS e um guia UART pronto para o segundo round.

## Próximos passos

A TV segue quieta na quarentena DNS enquanto o [setup-mibox4](projects-setup-mibox4-pt.html) cuida de tudo o que realmente assistimos. Quando bater a curiosidade de novo, um adaptador USB-UART de 3,3 V no Conector 9 traseiro é o único passo que falta para enfim ler aquele bendito script do `udhcpc` com os próprios olhos.

Confira a [página do projeto setup-philipstv](projects-setup-philipstv-pt.html) e o [repositório no GitHub](https://github.com/rodvieirasilva/setup-philipstv), ou veja como os vizinhos da sala foram configurados no [setup-mibox4](projects-setup-mibox4-pt.html) ([artigo do Mi Box 4](posts-mibox4-debloat-tuning-launcher-rj.html)) e no [setup-motog8power](projects-homelab-motog8power-pt.html).
