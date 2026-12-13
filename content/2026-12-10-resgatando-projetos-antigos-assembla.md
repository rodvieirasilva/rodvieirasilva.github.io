---
language: pt
stream: posts
title: "Resgatando Meus Projetos Antigos do Assembla: Dumps SVN, Conversão para Git e Uma Década de Projetos Paralelos"
slug: resgatando-projetos-antigos-assembla
date: 2026-12-10
extra:
  image: static/posts/covers/posts-resgatando-projetos-antigos-assembla.png
translates: posts-rescuing-old-assembla-projects
tags: svn, git, backup, assembla, migration
description: Como arquivei uma conta inteira do Assembla - 15 repositórios Subversion, 603 revisões e 2,2 GB de dumps - e converti tudo para Git sem perder um único commit.
---

O Assembla hospedou boa parte do meu código da época da faculdade: quinze repositórios Subversion criados entre 2010 e 2014 (com commits que remontam a 2009). Antes que um serviço hospedado desapareça - ou que uma conta expire sem aviso - eu queria uma cópia local de tudo, em um formato que eu ainda consiga abrir daqui a vinte anos. Foi assim que fiz, e automatizei o processo inteiro no [assembla-backup](projects-assembla-backup-pt.html).

## Passo 1: A API Só Ajuda em Parte

A [API v1 do Assembla](https://api-docs.assembla.cc/) expõe espaços, ferramentas, tickets e arquivos - mas não o código-fonte em si. O que ela entrega de ouro é: `GET /v1/spaces/<id>/space_tools/repo` devolve a URL e o tipo de cada repositório. Foi assim que descobri que todos os meus espaços eram Subversion (alguns escondidos atrás de abas antigas de Trac).

Os repositórios em si precisaram ser extraídos com `svnrdump`.

## Passo 2: Três Tipos de Credencial

- **Chave e segredo da API** autenticam a REST API.
- **Usuário e senha da conta** autenticam o servidor SVN - as chaves da API são rejeitadas lá.
- **Chaves SSH** só funcionam para repositórios Git no Assembla, não para SVN.

## Passo 3: Fazer o Dump de Tudo, Uma Vez

Escrevi o `backup-assembla.sh`: ele lista todos os espaços, salva os metadados da API em JSON e então faz o dump de cada repositório SVN em uma única pasta `backups/assembla/`. Rodar de novo pula o que já existe, acrescenta ao log e grava checksums. Se um dump SVN falha, ele tenta um clone Git via SSH como alternativa.

Dois detalhes práticos: ferramentas opcionais ausentes (tickets, arquivos) fazem a API responder 404, e o script trata isso como "vazio"; e os dois espaços antigos de Trac precisaram do caminho SVN padrão, porque a URL da ferramenta aponta para o Trac.

## Passo 4: Converter SVN em Git

Para cada dump, o `convert-to-git.sh` carrega tudo em um repositório SVN temporário com `svnadmin load`, detecta o layout (`trunk`/`branches`/`tags` ou plano), roda `git svn clone` com histórico completo e transforma os branches de tag do SVN em tags Git de verdade. Os dumps originais ficam guardados, então os repositórios Git são uma cópia extra, não um substituto.

Uma pegadinha: o Git não consegue nem inicializar em um compartilhamento SMB sem suporte a chmod/lock, então a conversão roda em disco local e os repositórios prontos são copiados para o NAS depois. Outra: um `git gc` automático rodando durante a cópia pode apagar objetos soltos no meio do caminho, então o script desativa o auto-gc e empacota cada repositório antes de copiar.

## Os Números (Anonimizados)

| | |
| --- | --- |
| Repositórios | **15** |
| Total de revisões | **603** |
| Commit mais antigo | **Outubro de 2009** |
| Commit mais recente | **Julho de 2016** |
| Tamanho total dos dumps | **2,2 GB** |
| Maior repositório | **1,3 GB** |
| Menor repositório | **menos de 1 KB** |
| Repositórios Git após conversão | **15** |

Sem nomes de projeto, sem nomes de arquivo - só uma década de projetos paralelos, a salvo de um serviço do qual não dependo mais.

## Como o Arquivo Fica

Tudo cai numa pasta só, reaproveitada entre execuções:

```
backups/assembla/
├── spaces.json                 # todos os espaços
├── spaces/<space>/             # metadados por espaço, URLs de repositório, tickets, documentos
├── svn/<space>.dump            # dumps completos dos repositórios SVN
├── git/<space>/                # repositórios Git convertidos
├── backup.log                  # log de execução, sempre acrescentado
└── SHA256SUMS                  # checksums dos dumps
```

Três decisões de projeto estão escondidas nessa árvore. Os metadados da API são salvos ao lado do código, então tickets e URLs de repositório sobrevivem mesmo se um dump falhar. O log é acrescentado, nunca sobrescrito, então uma segunda execução conta o que mudou. E os checksums são gravados na hora do dump, o que torna um download corrompido detectável anos depois, quando baixar de novo já não é opção.

## O Que a API Não Deu

Duas coisas nunca entraram no arquivo pela API: páginas de wiki e arquivos binários. A API do Assembla simplesmente não os expõe, então eles tiveram que vir do *Space Settings → Backup and Data Export* da interface. É o tipo de lacuna que você só descobre quando tenta restaurar alguma coisa - e é exatamente por isso que o projeto mantém essa observação no README.

O mesmo vale para credenciais: o servidor SVN só aceita o login da conta, não as chaves da API, e o `.env` (com as chaves) é ignorado pelo git enquanto a pasta `backups/` nunca sai do meu próprio armazenamento. Uma ferramenta de backup que vaza o que devia proteger seria piada de mau gosto.

## O Que Aprendi

- Um backup só é real quando você vê a restauração funcionando. Os 15 repositórios Git passam no `git fsck`.
- Acesso à API não é o mesmo que acesso ao código: planeje um segundo protocolo.
- Guarde os dumps crus. Converter é barato; baixar de novo um repositório que não existe mais é impossível.

## Páginas Relacionadas

- Projeto: [Assembla Backup](projects-assembla-backup-pt.html) - os scripts estão no [GitHub](https://github.com/rodvieirasilva/assembla-backup).
