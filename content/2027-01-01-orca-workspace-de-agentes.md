---
language: pt
stream: posts
title: "Como Integrei o Orca no Meu Fluxo de Trabalho com Agentes de IA"
slug: orca-workspace-de-agentes
date: 2027-01-01
translates: posts-orca-agent-workspace
extra:
  image: static/posts/covers/posts-orca-workspace-de-agentes.png
  mermaid: true
tags: ai, agents, orca, herdr, workflow, homelab, windows, ssh
description: Por que deixei os painéis de terminal e os scripts com sshpass para trás e fui para o Orca - 21 projetos, 22 worktrees, 106 sessões de agente - e a parede do SSH no Windows que finalmente me fez trocar.
---

A parte mais humilhante do meu setup de código com IA não é o modelo. É chegar na máquina.

Durante meses, rodar um agente em outro computador significava uma corrente longa: SSH, um multiplexador de terminal, um painel, send-keys. Quando o alvo era uma máquina Windows, a corrente quebrava no primeiro elo - o SSH simplesmente não colaborava - e junto ia a ideia inteira de comandar aquela máquina a partir do notebook. Hoje eu faço esse trabalho no Orca: 21 projetos cadastrados, 22 worktrees abertas agora, 106 sessões de agente no banco dele. Nenhuma sessão SSH no meio.

## De onde isso veio

Meu homelab é um Moto G8 Power rooteado num canto, rodando vinte serviços sob o process-compose - catalogado em [HomeLab: Servidor Residencial no Moto G8 Power](projects-homelab-motog8power-pt.html) e contado em [Meu Homelab Finalmente Me Diz Por Que Algo Quebrou](posts-observabilidade-homelab-openobserve.html). A maioria dos meus agentes não edita só arquivos: eles conversam por MCP com serviços que moram ali - memória compartilhada, o painel de processos, a ponte do WhatsApp, a pilha de observabilidade. O agente só é tão útil quanto o workspace onde ele roda, e por muito tempo meu workspace foi um shell e um monte de config de SSH.

## O problema com um shell

Um agente de linha de comando é um processo num terminal. Isso serve para uma tarefa. Desmonta quando você quer três agentes em paralelo, cada um na sua branch, alguns deles em outra máquina:

- cada tarefa é mais um terminal, mais um `cd`, mais um ambiente para lembrar;
- tarefas paralelas compartilham um único checkout e se atropelam;
- máquina remota significa SSH, e SSH significa que agora você depura chave, agente e sessão em vez de entregar código.

Eu tentei ter disciplina: sessões tmux, painéis nomeados, scripts embrulhando a dança inteira. O script de deploy de um dos meus serviços hospedados no Windows era literalmente `sshpass` + `ssh` + [herdr](https://github.com/herdrdev/herdr) `pane send-keys` + `Ctrl+C`. Funciona - exatamente enquanto o SSH funciona.

E o herdr em si é muito bom: um gerenciador de workspace de terminal para agentes de código, com workspaces, abas, painéis e sessões. Continuo com ele instalado (0.9.5). Mas ele é um workspace *dentro de um shell numa máquina*: para comandar o PC Windows eu precisava entrar por SSH primeiro. Quando o SSH no Windows não colaborou, os painéis ficaram inalcançáveis e a abordagem inteira evaporou.

## O que mudou com o Orca

O Orca não é um shell melhor - é uma unidade de trabalho diferente. É uma IDE para desenvolvimento paralelo com agentes, e as coisas que eu montava na mão viraram cidadãs de primeira classe:

```mermaid
flowchart LR
  P[projeto] --> M[worktree principal]
  P --> A[worktree da tarefa A]
  P --> B[worktree da tarefa B]
  A --> AG1[agente + terminal]
  B --> AG2[agente + terminal]
  AG1 --> R[revisão e merge]
  AG2 --> R
```

- **Projetos são duráveis.** 21 dos meus estão cadastrados, do repositório do homelab ao blog que você está lendo. Projeto não é pasta onde eu dou `cd` - é uma coisa com setups de host e histórico.
- **Cada tarefa ganha uma worktree.** 22 ativas agora. Agentes em paralelo ficam isolados por construção, então dois deles nunca editam o mesmo arquivo por acidente; juntar de volta é revisão, não corrida.
- **Agentes são de primeira classe.** Sessões, contas, escolha de modelo, skills - 25 instaladas no meu setup - e 464 comandos no schema de agentes. Eu não cuido de um processo; eu conduzo sessões.
- **Automações rodam sem mim.** Duas configuradas; a que está ativa confere um pull request todo dia às 9 e me reporta. É um cron com memória e contexto.
- **Tem um navegador embutido.** Usei ele enquanto escrevia este post para conferir os dashboards do OpenObserve. Um agente que abre página, clica, tira print e verifica é bicho diferente de um que só edita texto.

A escala não é demonstração: 6,6 GB de dados de agente nesta máquina - 4,3 GB de contas gerenciadas, 958 MB de transcrições de sessão, um banco de sessões de 367 MB. É a cara de um fluxo de trabalho depois de meses de uso diário, não de um experimento de fim de semana.

![Orca no meu fluxo de agentes: 21 projetos, 22 worktrees, 106 sessões, 25 skills, 2 automações, 464 comandos, 6,6 GB de dados de agente](/static/posts/covers/posts-orca-workspace-de-agentes.png)

E a questão das máquinas: o Orca chega nas máquinas pelos próprios hosts e ambientes emparelhados, em vez da minha config de SSH. Onde antes eu precisava de uma sessão SSH interativa para ter um painel numa máquina remota, o workspace resolve.

## O celular no meio

Preciso falar do celular, porque é a parte que as pessoas perguntam. O Moto G8 Power não é um notebook que por acaso fica ligado - é a metade sempre ligada deste setup:

- **20 serviços** sob o process-compose, do DNS e do proxy reverso aos servidores MCP que meus agentes chamam;
- **1 dia e 4 horas de uptime**, 65% de bateria, 10 GB livres de 49 GB;
- algo em torno de **9.000 linhas de log por hora** chegando no OpenObserve, com 14 dias de retenção.

Meus agentes usam ele o tempo todo: memória que sobrevive à sessão, o painel de processos por MCP, alerta no WhatsApp quando algo quebra. O notebook é onde os agentes pensam; o celular é onde o homelab responde.

## O que aprendi

- **Agentes precisam de um workspace, não de um shell.** O terminal nunca foi o produto - era a interface que eu tinha. Worktrees, sessões e contexto são o produto.
- **SSH é um protocolo, não um workspace.** No momento em que a conexão vira o gargalo, você está resolvendo o problema errado.
- **Máquina remota é o teste de verdade.** Agente local é fácil. A caixa Windows é onde o modelo baseado em shell mostrou seu limite.
- **Conte as coisas.** 21 projetos, 22 worktrees, 106 sessões - números assim dizem mais sobre um fluxo do que qualquer resenha.

## O que vem depois

Consolidar o que ainda está hospedado no Windows, escrever mais automações (a vigia de PR é o modelo) e manter a pilha do celular entediante - o que, para um homelab, é o maior elogio. O herdr fica instalado para trabalho rápido de terminal; o Orca é onde os agentes moram agora.

O homelab onde isso se encaixa está em [setup-motog8power](https://github.com/rodvieirasilva/setup-motog8power) e em [HomeLab: Servidor Residencial no Moto G8 Power](projects-homelab-motog8power-pt.html), a história da observabilidade está em [Meu Homelab Finalmente Me Diz Por Que Algo Quebrou](posts-observabilidade-homelab-openobserve.html), e o painel que os agentes leem é o [process-compose-webui](projects-process-compose-webui-pt.html).
