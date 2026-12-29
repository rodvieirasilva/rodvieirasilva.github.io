---
language: pt
stream: posts
title: "Aquisição em Projetos de TI: O Processo Decisório em Startups sob Restrição Orçamentária (TCC do MBA)"
slug: aquisicao-projetos-ti-startups-restricao-orcamentaria
date: 2026-12-10
extra:
  image: static/posts/covers/posts-aquisicao-projetos-ti-startups-restricao-orcamentaria.png
translates: posts-it-project-procurement-startups-budget-constraints
tags: project-management, finops, cloud, architecture, mba, usp-esalq
description: Resumo do meu TCC no MBA em Gestão de Projetos pela USP/Esalq sobre aquisição de infraestrutura em nuvem em startups sob restrição orçamentária — unindo análise make-or-buy, matriz multicritério, gestão de riscos e a proposição preliminar do modelo MEAD.
---

Como Trabalho de Conclusão de Curso (TCC) do **MBA em Gestão de Projetos** pela **[USP/Esalq](https://mbauspesalq.com/)** (sob orientação do Prof. Dr. Fabricio Martins Lacerda, **nota final 10/10**), investiguei um dilema bem concreto que acompanha equipes de engenharia em empresas de base tecnológica:

> **Como estruturar a governança e a tomada de decisão na etapa de aquisição para viabilizar um projeto de TI em uma startup sob restrição orçamentária?**

Este post apresenta um resumo do trabalho — *Aquisição em projetos de TI: o processo decisório em startups sob restrição orçamentária* — cobrindo o comparativo de custos normalizados, a matriz multicritério, a análise de sensibilidade, o registro de riscos e a proposição preliminar do **Modelo Estruturado de Apoio à Decisão (MEAD)**.

## Contexto e Metodologia

Grande parte da literatura de gerenciamento de aquisições (como as diretrizes do PMI) parte da realidade de grandes corporações, enquanto os estudos de custos em nuvem costumam focar apenas na engenharia de software. Startups em estágio inicial vivem no ponto de tensão entre esses dois mundos: o orçamento atua como delimitador da arquitetura, mas a confiabilidade técnica e a integridade dos dados continuam indispensáveis.

Para analisar esse cenário na prática, conduzi um estudo de caso único qualitativo aplicado, combinando observação participante e análise documental, em uma pequena startup brasileira de modelagem de dados (mantida anônima conforme aprovação ética institucional — FDE). Uma equipe remota de cinco desenvolvedores precisava viabilizar um ambiente de banco de dados relacional **PostgreSQL de 200 GB** para dados financeiros públicos com cargas completas semanais, preservando o fluxo de caixa.

Três artefatos centrais foram triangulados segundo as etapas de aquisição do PMI:
1. **Planejamento (*make-or-buy*):** Planilha comparativa de custos normalizados.
2. **Seleção de fontes:** Matriz de decisão multicritério ponderada + análise de sensibilidade *post hoc* em sete cenários.
3. **Monitoramento e controle:** Registro qualitativo de riscos com probabilidade, impacto, criticidade, grau nos objetivos e controlabilidade.

## 1. Comparativo de Custos (*Make-or-Buy*)

Para preservar a confidencialidade financeira, a opção mais cara recebeu o **índice-base 100**, e as demais — incluindo a estimativa de **10 horas mensais** de manutenção interna na infraestrutura própria — foram calculadas proporcionalmente:

| Alternativa | Custo Mensal (Índice) | Automação | Risco Operacional | Impacto no Fluxo de Caixa |
| --- | --- | --- | --- | --- |
| Plataforma SaaS especializada | **67** | Alto | Baixo | Alto impacto; consome parcela relevante do orçamento |
| Serviço de banco gerenciado | **100** | Médio | Baixo | Impacto crítico; maior custo avaliado |
| Infraestrutura em Nuvem (IaaS / Containers) | **36** *(34 infra + 2 ops)* | Baixo | Alto | Baixo impacto; alinhado à restrição orçamentária |

A opção por IaaS (AWS EC2) representou uma redução relativa de **~46%** frente ao SaaS e **64%** frente ao Serviço Gerenciado — desde que a equipe interna tivesse proficiência para absorver a rotina operacional.

## 2. Matriz Multicritério e Análise de Sensibilidade

Para não decidir apenas pelo menor preço, a equipe técnica e a diretoria avaliaram as três alternativas em cinco critérios ponderados (escala de 1 a 5):

| Critério | Peso | SaaS | Gerenciado | IaaS |
| --- | --- | --- | --- | --- |
| Aderência orçamentária (Baixo custo) | 5 | 2 | 1 | 5 |
| Capacidade de armazenamento (200 GB) | 5 | 5 | 5 | 5 |
| Flexibilidade operacional (desligamento programado) | 4 | 1 | 3 | 5 |
| Facilidade de gerenciamento | 2 | 5 | 4 | 2 |
| Consolidação de recursos (múltiplas aplicações) | 3 | 1 | 1 | 5 |
| **Pontuação ponderada** | — | **52** | **53** | **89** |

Um ponto curioso surgiu mesmo entre as opções não escolhidas: o Serviço Gerenciado (53) encostou no SaaS (52) apesar do custo mais alto, compensado pela maior flexibilidade operacional.

Para testar a robustez da escolha contra a subjetividade dos pesos e notas, conduzi uma **análise de sensibilidade com sete cenários (C1 a C7)**:
- **O IaaS manteve a liderança** mesmo reduzindo o peso orçamentário de 5 para 1 (**C1: 69 vs. 49**), com pesos iguais (**C2: 66 vs. 42**), removendo o requisito eliminatório de 200 GB (**C4: 64 vs. 28**) e sob sobrecarga moderada de manutenção (**C5: 63 vs. 53**).
- **A decisão se inverteu** em três fronteiras claras:
  - **C3 (Operação 24/7 + caixa folgado + foco gerencial):** SaaS passou à frente (**54 vs. 50**).
  - **C6 (Escalada severa de manutenção e instabilidade no IaaS):** Serviço Gerenciado assumiu a liderança (**53 vs. 50**).
  - **C7 (Crescimento sem senioridade dedicada):** SaaS venceu com folga (**58 vs. 48**).

## 3. Aceitação de Risco como Governança Pragmática

Escolher IaaS significou reter conscientemente parte do risco operacional em troca de fôlego financeiro. O registro de riscos priorizou três frentes de **Criticidade Alta**:
- **Indisponibilidade** → scripts automatizados de recriação do ambiente.
- **Perda de dados** → rotinas programadas de backup e exportação.
- **Falha de segurança** → configuração estrita de acesso e rede.

A análise multidimensional deixou claro que a estratégia só se sustentou porque a equipe já possuía **Alta Controlabilidade** técnica interna — e porque o objetivo primário afetado em falhas era o **Cronograma** (atraso operacional), e não multas ou custos financeiros diretos.

## 4. Proposição Preliminar do Modelo MEAD

A partir das evidências do caso, o trabalho propõe preliminarmente o **Modelo Estruturado de Apoio à Decisão (MEAD)** — um ciclo contínuo que conecta **Requisitos + Orçamento + Proficiência da Equipe** à ponderação multicritério, mitigação de riscos e monitoramento contínuo.

Em vez de impor migrações automáticas, o MEAD sugere **quatro gatilhos de reavaliação** (com limites a serem calibrados em cada organização):

1. **Gatilho Operacional (Custo Homem-Hora):** Quando o custo das horas extras de manutenção interna se aproxima ou supera a economia mensal frente ao SaaS ou Serviço Gerenciado.
2. **Gatilho de Impacto (Risco Materializado):** Quando a recorrência de incidentes ou o tempo de indisponibilidade ultrapassam a tolerância mensal e degradam as entregas da engenharia.
3. **Gatilho Financeiro (Desafogo de Caixa):** Quando novos aportes (*funding*) ou estabilidade de receita permitem reponderar o peso máximo dado ao orçamento.
4. **Gatilho Comercial e Contratual (Extensão FinOps):** Quando reajustes tarifários, custos surpresa de tráfego/armazenamento, mudanças de licenciamento ou queda de SLA alteram a linha de base original.

## Principais Lições Aprendidas

- **Separar requisitos eliminatórios de critérios discriminatórios** antes de pontuar a matriz.
- **Antecipar a análise de riscos e a análise de sensibilidade** para antes da aprovação executiva.
- **Manter controles leves em startups enxutas:** No acompanhamento pós-implantação, medições manuais perdem fôlego quando o volume de incidentes cai; por isso, o monitoramento deve se apoiar em telemetria automatizada (alertas de faturamento e logs de disponibilidade).

## Páginas Relacionadas

- A webcam virtual em Rust que construí para apresentar este TCC ao vivo sem risco de queda: [Criei uma Webcam Virtual em Rust à Prova de Falhas Para Não Cair na Banca do Meu TCC](posts-phonecam-webcam-virtual-rust.html) ([projeto phonecam](projects-phonecam-pt.html)).
- Formação completa e experiência no meu [Currículo](resume-pt.html) e na página [Sobre](about-pt.html).
- Meu TCC da graduação em Engenharia da Computação na FACENS: [Compiler With Fuzzy](projects-compiler-with-fuzzy-pt.html).
- Bastidores técnicos deste site: [Bem-vindo à Minha Nova Casa na Web](posts-bem-vindo-ao-meu-novo-site.html).
