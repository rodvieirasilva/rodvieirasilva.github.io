---
language: pt
title: Assembla Backup
slug: assembla-backup-pt
date: 2026-12-02
translates: projects-assembla-backup
tags: bash, svn, git, backup, assembla
description: Scripts em shell para arquivar uma conta inteira do Assembla - metadados dos espaços via API, dumps completos do Subversion e conversão de cada dump em um repositório Git pronto para uso.
extra:
  language: Bash
  repo_url: https://github.com/rodvieirasilva/assembla-backup
  technologies: ["Bash", "Subversion", "git-svn", "Assembla API", "Gitleaks", "mise"]
  featured: false
---

**Assembla Backup** é um conjunto de scripts em shell que resgata uma conta inteira do [Assembla](https://www.assembla.com/) antes que ela desapareça: arquiva os metadados dos espaços pela API, faz o dump de todos os repositórios Subversion e converte cada dump em um repositório Git pronto para uso.

## O Que Ele Faz

- **`backup-assembla.sh`:** lista todos os Espaços pela API v1 do Assembla, salva metadados do espaço, URLs dos repositórios, tickets e metadados de arquivos em JSON, e então faz o dump de cada repositório Subversion com `svnrdump` (cobrindo também os espaços antigos de Trac), com fallback para clone Git via SSH se um dump falhar.
- **`convert-to-git.sh`:** carrega cada dump em um repositório SVN temporário, detecta o layout (`trunk`/`branches`/`tags` ou plano), roda `git svn clone` com histórico completo e transforma os branches de tag do SVN em tags Git de verdade.

Tudo se acumula em uma única pasta `backups/assembla/`: `spaces/` para os dados da API, `svn/` para os dumps originais e `git/` para os repositórios convertidos. Rodar o backup de novo só busca o que falta.

## Notas de Engenharia

- As chaves de API do Assembla não autenticam no servidor SVN - os dumps dos repositórios exigem o login da própria conta.
- Chaves SSH só funcionam para repositórios Git, não para SVN sobre SSH.
- Ferramentas opcionais ausentes (tickets, arquivos) fazem a API responder 404; o script trata isso como vazio em vez de falhar.
- A conversão roda em disco local porque o Git não consegue ser inicializado em compartilhamentos de rede sem suporte a lock/chmod (como SMB).

## Segurança

O repositório traz apenas o `.env.example`. O `.env` real e todo o arquivo `backups/` ficam no `.gitignore`, e `mise run verify` roda o Gitleaks sobre a árvore de trabalho.

## Artigo Relacionado

- [Resgatando Meus Projetos Antigos do Assembla: Dumps SVN, Conversão para Git e Uma Década de Projetos Paralelos](posts-resgatando-projetos-antigos-assembla.html)
