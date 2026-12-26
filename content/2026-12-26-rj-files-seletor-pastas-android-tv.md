---
language: pt
stream: posts
title: "O Android TV não tem seletor de pastas — como uma atualização quebrada me fez blindar o meu"
slug: rj-files-seletor-pastas-android-tv
translates: posts-rj-files-android-tv-folder-picker
date: 2026-12-26
extra:
  image: static/projects/rj-files.png
  mermaid: true
tags: android-tv, java, saf, mibox4, homelab, testing, tiviate
description: Uma atualização do Tiviate na noite de Natal no meu Mi Box 4 quebrou assinaturas de APK, desmontou o pendrive adotado e me prendeu no meu próprio seletor de pastas - então fiz uma revisão adversária em duas passadas e transformei um quebra-galho de 200 linhas no RJ Files.
---

Na noite de Natal, apertei **Atualizar** no [Tiviate](https://github.com/Amitk2108/tiviate) no meu [Mi Box 4](projects-setup-mibox4-pt.html) para baixar a [`v0.9.28`](https://github.com/Amitk2108/tiviate/releases/tag/v0.9.28) — a versão que tinha acabado de mergear o meu próprio servidor MCP local ([PR #204](https://github.com/Amitk2108/tiviate/pull/204)) — e assisti três coisas quebrarem em vinte segundos.

O Android recusou o APK por divergência de assinatura. O pendrive SanDisk adotado sofreu um `BAD_REMOVAL` que apagou `/storage/emulated/0` do mapa. E quando tentei fazer backup antes de reinstalar, o meu próprio seletor de pastas me prendeu numa tela vazia, sem nenhum jeito de confirmar uma pasta pelo controle remoto da TV.

Aquela noite transformou um quebra-galho rápido no [RJ Files](projects-rj-files-pt.html) ([`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0)).

## De onde isso veio

Uma semana antes, eu tinha finalizado a arrumação do Xiaomi Mi Box 4 da sala no [setup-mibox4](projects-setup-mibox4-pt.html) ([artigo de debloat e tuning do Mi Box 4](posts-mibox4-debloat-tuning-launcher-rj.html)): debloat reversível por ADB sem root, ajustes de desempenho e launcher próprio. Ao mesmo tempo, vinha contribuindo direto no [Tiviate](https://github.com/Amitk2108/tiviate) (listado no [meu currículo](resume-pt.html)) — primeiro o controle de atraso de legenda ([PR #207](https://github.com/Amitk2108/tiviate/pull/207)) e depois um servidor local opcional de MCP e Skill/REST ([PR #204](https://github.com/Amitk2108/tiviate/pull/204)) para meus agentes de IA consultarem canais pelo Wi-Fi. Como eu testava esses PRs direto na TV, a caixa ainda rodava minha build local de debug `0.9.7`.

A disciplina com armazenamento no Android já estava fresca na cabeça por causa do [UBack](projects-uback-pt.html) ([artigo do UBack](posts-uback-backup-android.html)) e dos checklists do [ai-utils](projects-ai-utils-pt.html) ([artigo sobre os checklists](posts-ai-utils-checklists-de-engenharia.html)). Só que eu ainda não tinha aplicado nada disso ao pequeno seletor que remendei para o Mi Box.

## Por que o Mi Box 4 não tem seletor de pastas

No Android TV 9 de fábrica, a Xiaomi remove por completo o `com.android.documentsui` do AOSP. No lugar entra o `com.android.tv.frameworkpackagestubs/.Stubs$DocumentsStub`, um stub cuja única função é interceptar `OPEN_DOCUMENT`, `OPEN_DOCUMENT_TREE` e `CREATE_DOCUMENT` e recusar tudo para os apps não fecharem com `ActivityNotFoundException`.

Para contornar isso uma semana antes, escrevi um protótipo de ~200 linhas (`app.rjfiles`): um `DocumentsProvider` e uma `PickActivity`. Passou num teste feliz via ADB, e eu toquei a vida — até a noite de Natal cobrar com juros cada atalho.

## Desmontando as três falhas

### 1. O choque de assinatura do Tiviate — e o resgate com `run-as`

O PackageManager barrou a atualização por cima na hora:

```text
Package app.tiviate signatures do not match previously installed version
```

A build local `0.9.7` estava assinada com `Android Debug`, enquanto a [`v0.9.28`](https://github.com/Amitk2108/tiviate/releases/tag/v0.9.28) oficial usava a chave de release do projeto. Trocar exigia desinstalar a `0.9.7` antes. Como ela era debuggable, `adb shell run-as app.tiviate` salvou a noite: extraí o banco SQLite (2 playlists e 22 itens de histórico) e todas as 152 configurações protobuf do DataStore, gerei um backup JSON legítimo no Formato 1 do Tiviate, conferi o arquivo e só então instalei a [`v0.9.28`](https://github.com/Amitk2108/tiviate/releases/tag/v0.9.28) oficial.

### 2. A armadilha de foco no controle (e uma permissão esquecida)

Em seguida, abri meu seletor para apontar o Tiviate [`v0.9.28`](https://github.com/Amitk2108/tiviate/releases/tag/v0.9.28) para uma pasta de backup — e fiquei preso na tela:

- **`SELECT THIS FOLDER` tinha fundo estático sem anel de foco** e morava *abaixo* do `ListView`, invisível e ruim de alcançar.
- **`refresh()` chamava `list.requestFocus()` sem verificar nada.** Entrar numa pasta vazia jogava o foco dentro de uma lista vazia onde o D-pad não ia para lugar nenhum.
- **`WRITE_EXTERNAL_STORAGE` nem existia no `AndroidManifest.xml`.** Mesmo chegando ao botão, as gravações SAF pelo `FileBroker` falhariam na hora com `EACCES`.

No sofá, com o controle numa mão e o notebook na outra, dei risada sozinho: eu tinha criado um seletor para TV que não selecionava pasta pelo controle e nem conseguia gravar nela.

### 3. O beco sem saída sem o SanDisk

Enquanto eu inspecionava o armazenamento por ADB, o pendrive SanDisk adotado sofreu um `BAD_REMOVAL`. No Android TV com armazenamento adotado, perder esse pendrive deixa `/storage/emulated/0` desmontado — travando qualquer seletor que só olhe para `Environment.getExternalStorageDirectory()`.

A saída precisava morar no próprio `FileBroker`: uma **raiz `local:` sempre disponível**, apoiada no diretório interno `filesDir/Storage` (semeado com `Downloads/` e `Tiviate/` na primeira execução). Como o `FileBroker` serve `local:` sob o mesmo contrato `DocumentsProvider` de `primary:` e dos pendrives portáteis, URIs persistidas `content://app.rjfiles/tree/local:...` funcionam com ou sem USB/SD conectado.

```mermaid
flowchart LR
  APP["Tiviate / Apps TV"] -->|"OPEN_DOCUMENT_TREE"| RJ["RJ Files<br/>PickActivity + FileBroker"]
  RJ --> PRI["primary:<br/>Armaz. emulado"]
  RJ --> USB["UUID:<br/>USB portátil"]
  RJ --> LOC["local:<br/>Fallback interno"]
```

## Redesenhando para o D-pad da sala

Com `local:` funcionando, refiz a `PickActivity` pensando no uso real pelo controle:

- **Barra de ações no topo, acima da lista:** `✓ SELECT THIS FOLDER` (`✓ SAVE HERE` ao salvar), `↑ UP`, `+ NEW FOLDER`, `STORAGE`, `↻ REFRESH` e `CANCEL` ficam no topo com bordas de foco de alto contraste.
- **Foco automático inteligente:** Abrir uma pasta vazia ou sem subpastas leva o foco direto para `✓ SELECT THIS FOLDER`, confirmando com um único **OK**.
- **Atalhos diretos:** **DIREITA** / **MENU** salta de qualquer linha para o botão principal; **ESQUERDA** / **VOLTAR** sobe um nível ou volta à lista de unidades.

![Seleção de pasta pelo D-pad no RJ Files](static/posts/rj-files-android-tv-folder-picker/select-folder.gif)
*Navegação pelo D-pad em `OPEN_DOCUMENT_TREE`: abrir uma pasta sem subpastas foca automaticamente `✓ SELECT THIS FOLDER` para confirmar com um toque.*

![Criação de nova pasta com foco automático em SELECT THIS FOLDER](static/posts/rj-files-android-tv-folder-picker/new-folder.gif)
*Criando pasta via `+ NEW FOLDER`: apertar **CREATE** abre o diretório novo, fecha o teclado da TV e foca `✓ SELECT THIS FOLDER`.*

![Fallback interno automático quando não há USB ou SD montado](static/posts/rj-files-android-tv-folder-picker/no-usb-fallback.gif)
*Sem USB ou SD montado, o RJ Files expõe automaticamente `Mi Box Internal (No USB/SD)` (`local:`) com `Downloads/` e `Tiviate/` prontos para uso.*

Até os GIFs são práticos de manter: `scripts/generate-gifs.sh` renderiza cada quadro em `960×540` de forma determinística via Chromium headless (`scripts/gif-renderer.html`) e monta o loop com `ffmpeg` (`palettegen` + `paletteuse`), recriando os três com `mise run gifs` sem encostar na TV da sala.

## A revisão adversária em duas passadas

O seletor já funcionava, mas `app.rjfiles` agora estava no caminho crítico como `DocumentsProvider` do sistema. Trazendo a mentalidade do [UBack](projects-uback-pt.html) e do [ai-utils](projects-ai-utils-pt.html), rodei uma **revisão de código adversária em duas passadas** — Passada 1 sobre contrato SAF, segurança, symlinks e sistema de arquivos (`FileBroker` + `StoragePaths`), e Passada 2 sobre ciclo de vida da `Activity`, ANRs e UX de TV (`PickActivity`).

Cada achado era real, perigoso e foi corrigido em [`f2389a0`](https://github.com/rodvieirasilva/rj-files/commit/f2389a0a59777862b82cc93c9d843e0ae73b10aa) ([`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0)):

| Achado | Como quebraria | Correção na [`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0) |
| :--- | :--- | :--- |
| **Armadilha de exclusão com symlinks** | `File.isDirectory()` segue links simbólicos — apagar uma pasta podia varrer diretórios fora da raiz, dar `StackOverflowError` em ciclos ou travar em symlinks quebrados. | `Os.lstat()` + `S_ISLNK` via `isSymlink()` / `existsNoFollow()` para `deleteRecursive()` remover o link sem entrar nele. |
| **Bug de migração de permissão no `renameDocument()` do Android 9** | Chamar `revokeDocumentPermission()` dentro de `renameDocument()` apagava o grant do chamador *antes* de `DocumentsProvider.call()` migrá-lo — e devolver ID não nulo num rename sem troca revogava o acesso de todos os apps ao arquivo intacto. | Devolver `null` quando o nome não muda e deixar o framework migrar as permissões. |
| **Renomeação só de caixa em FAT32 / `sdcardfs`** | Renomear `foo.txt` → `Foo.txt` fazia `dst.exists()` retornar `true` ignorando caixa e abortar. | Checagem de mesmo inode via `Os.lstat()` (`st_dev` + `st_ino`) dispara passo intermediário `.rjtmp.<uuid>` com reversão. |
| **`createDocument()` atômico e `MUTATION_LOCK`** | Criações simultâneas ou nomes iguais podiam sobrescrever arquivos silenciosamente ou sofrer corrida TOCTOU entre arquivo e pasta. | `createUniqueEntry()` usa `createNewFile()` / `mkdir()` atômicos sob `MUTATION_LOCK` e desambigua (`base (1).ext`) dentro de 255 bytes UTF-8. |
| **I/O na thread principal e crash do `TimSort`** | Listar pendrives lentos na thread de UI causava ANR, e ordenar metadados mutáveis de `File` viola o contrato do `TimSort`. | `ExecutorService` de thread única + contador monotônico `AtomicLong` + `snapshotAndSort()` antes da ordenação. |
| **Hot-plug, morte do processo e teclado da TV** | Desplugar USB deixava listas velhas; matar processo perdia o caminho; salvar sobrescrevia sem perguntar; o teclado ficava cobrindo os botões. | `BroadcastReceiver` ativo para `ACTION_MEDIA_*`, `onSaveInstanceState`, confirmação de sobrescrita e dispensa pelo `InputMethodManager`. |

De bônus, o Android Lint (`lintDebug`) pegou outro detalhe: `List.sort()` exige API 24 num app com `minSdk 23`; trocar para `Collections.sort()` evitou um `NoSuchMethodError` no Android 6.

Este é o núcleo do `StoragePaths.deleteRecursive()` após a Passada 1:

```java
static boolean deleteRecursive(File target, SymlinkCheck symlinkCheck) {
    if (target == null) return false;
    boolean exists = symlinkCheck != null ? symlinkCheck.existsNoFollow(target) : target.exists();
    if (!exists) return false;
    if (symlinkCheck != null && symlinkCheck.isSymlink(target)) {
        return target.delete();
    }
    if (target.isDirectory()) {
        File[] children = target.listFiles();
        if (children != null) {
            for (File child : children) {
                if (!deleteRecursive(child, symlinkCheck)) return false;
            }
        }
    }
    return target.delete();
}
```

Isolar resolução de caminhos, travas contra travessia, exclusão segura de symlinks, renomeação por caixa e desambiguação em `StoragePaths` (Java puro) também destravou **13 testes unitários rápidos em JUnit 4** (`StoragePathsTest`), exercitando diretórios temporários e symlinks POSIX reais na JVM em menos de um segundo.

## Saindo de submódulo git para repositório independente

O protótipo começou dentro do [setup-mibox4](projects-setup-mibox4-pt.html) e passou brevemente por um submódulo git. Hoje o [RJ Files](https://github.com/rodvieirasilva/rj-files) caminha sozinho, publicando `rj-files.apk` assinado e `SHA256SUMS.txt` a cada tag ([`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0)). Em [`eefdf8d`](https://github.com/rodvieirasilva/setup-mibox4/commit/eefdf8d2c56bc4b2fb9847ef1761a1ed30c132b8), o [setup-mibox4](projects-setup-mibox4-pt.html) trocou o submódulo por `scripts/setup/rj-files.sh` (`mise run rj-files`), que baixa o APK, confere o SHA-256, instala com `adb install -r` e concede permissões de armazenamento automaticamente. Assinar com uma keystore de debug fixa mantém futuras atualizações por cima sem quebrar permissões SAF já persistidas.

## O que aprendi

- **Um "quebra-galho pequeno" vira infraestrutura crítica assim que vira `DocumentsProvider`.** Symlinks, caixa no FAT32, migração de permissões e hot-plug USB deixam de ser detalhes opcionais.
- **UX de TV é um grafo de foco.** Um botão abaixo do `ListView` com `refresh()` roubando o foco para uma lista vazia já nasce quebrado no controle remoto.
- **Armazenamento adotado some no meio do uso.** Uma raiz interna `local:` sempre disponível evita que um esbarrão no pendrive bloqueie backups.
- **Duas passadas de revisão adversária valem mais que dez cliques no caminho feliz.** Separar Java puro (`StoragePaths`) com JUnit 4 e Android Lint trocou achismo por prova.

## O que vem depois

O Tiviate [`v0.9.28`](https://github.com/Amitk2108/tiviate/releases/tag/v0.9.28) agora roda tranquilo no Mi Box 4, com backup pelo RJ Files [`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0) e controle via MCP no Wi-Fi. O próximo passo é ampliar os testes em hardware real conforme novos apps SAF entrem na caixa — e nunca mais colocar um provider de sistema "provisório" de 200 linhas em produção sem uma revisão adversária antes.

## Páginas Relacionadas

- Página do projeto: [RJ Files](projects-rj-files-pt.html) ([GitHub](https://github.com/rodvieirasilva/rj-files) · [`v1.2.0`](https://github.com/rodvieirasilva/rj-files/releases/tag/v1.2.0))
- Automação do Mi Box 4: [setup-mibox4](projects-setup-mibox4-pt.html) · [artigo de debloat e tuning do Mi Box 4](posts-mibox4-debloat-tuning-launcher-rj.html)
- Confiabilidade e checklists: [UBack](projects-uback-pt.html) ([artigo](posts-uback-backup-android.html)) · [ai-utils](projects-ai-utils-pt.html) ([artigo](posts-ai-utils-checklists-de-engenharia.html))
- PRs no Tiviate e histórico: [Meu currículo](resume-pt.html) · [Sobre](about-pt.html)
