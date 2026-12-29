---
language: en
stream: posts
title: "IT Project Procurement: Decision-Making in Startups Under Budget Constraints (MBA Thesis)"
slug: it-project-procurement-startups-budget-constraints
date: 2026-12-10
extra:
  image: static/posts/covers/posts-it-project-procurement-startups-budget-constraints.png
tags: project-management, finops, cloud, architecture, mba, usp-esalq
description: Summary of my USP/Esalq MBA in Project Management thesis on cloud infrastructure procurement in budget-constrained startups — combining make-or-buy analysis, multicriteria decision matrices, risk registers, and the preliminary MEAD governance model.
---

As the capstone project (*TCC*) for my **MBA in Project Management** at **[USP/Esalq](https://mbauspesalq.com/)** (advised by Prof. Dr. Fabricio Martins Lacerda, **final score 10/10**), I researched a practical challenge I have lived through across multiple engineering teams:

> **How do governance and decision-making work during IT procurement when a startup needs reliable cloud infrastructure under tight budget constraints?**

This post summarizes the thesis — *IT Project Procurement: Decision-Making in Startups Under Budget Constraints* — including the normalized cost analysis, multicriteria decision matrix, sensitivity analysis, risk register, and the preliminary **Structured Decision Support Model (MEAD)**.

## Context & Research Method

Most project procurement literature (such as PMI guidelines) is written with large enterprises in mind, while cloud cost literature focuses heavily on pure software engineering mechanics. Early-stage startups sit right in the middle: cash preservation acts as an architectural boundary, yet technical reliability and data integrity still matter.

To study this in practice, I conducted an applied qualitative single-case study (with participant observation and documentary triangulation) in a small Brazilian data-modeling startup (anonymized under the institutional ethical review, *FDE*). A distributed team of five engineers needed to provision a **200 GB PostgreSQL** relational database environment for public financial data with weekly full loads, while protecting cash runway.

Three formal artifacts were analyzed across PMI's procurement stages:
1. **Planning (Make-or-Buy):** Normalized cost comparison spreadsheet.
2. **Conducting Procurement (Source Selection):** Weighted multicriteria decision matrix + 7-scenario *post hoc* sensitivity analysis.
3. **Monitoring & Controlling:** Qualitative risk register with probability, impact, criticality, objective impact, and controllability.

## 1. Make-or-Buy Cost Comparison (Normalized Index)

To preserve confidentiality, the most expensive option was normalized to **index 100**, and all other costs — including an estimated **10 hours/month** of internal maintenance effort for self-managed infrastructure — were scaled proportionally:

| Alternative | Monthly Cost (Index) | Automation | Operational Risk | Cash-Flow Impact |
| --- | --- | --- | --- | --- |
| Specialized SaaS Platform | **67** | High | Low | High impact; consumes a large share of the budget |
| Managed Database Service | **100** | Medium | Low | Critical impact; highest cost evaluated |
| Cloud Infrastructure (IaaS / Containers) | **36** *(34 infra + 2 ops)* | Low | High | Low impact; aligned with budget constraints |

Moving to self-managed IaaS (AWS EC2) represented a **~46% reduction** compared to SaaS and **64%** compared to a Managed Database Service — provided the internal team could absorb the operational burden.

## 2. Multicriteria Source Selection & Sensitivity Analysis

Rather than deciding on price alone, the engineering team and executive leadership scored all three options across five weighted criteria (scale 1–5):

| Criterion | Weight | SaaS | Managed | IaaS |
| --- | --- | --- | --- | --- |
| Budget adherence (Low cost) | 5 | 2 | 1 | 5 |
| Storage capacity (200 GB) | 5 | 5 | 5 | 5 |
| Operational flexibility (scheduled shutdowns) | 4 | 1 | 3 | 5 |
| Ease of management | 2 | 5 | 4 | 2 |
| Resource consolidation (co-hosting workloads) | 3 | 1 | 1 | 5 |
| **Weighted Score** | — | **52** | **53** | **89** |

An interesting finding emerged even between the two non-selected options: Managed Service (53) caught up to SaaS (52) despite its higher raw cost because of superior operational flexibility.

To test robustness against subjective weights and scores, I ran a **7-scenario sensitivity analysis (C1–C7)**:
- **IaaS stayed ahead** even when budget weight was dropped from 5 to 1 (**C1: 69 vs. 49**), under equal weights (**C2: 66 vs. 42**), when removing the non-discriminating 200 GB qualifier (**C4: 64 vs. 28**), and under moderate maintenance overhead (**C5: 63 vs. 53**).
- **Decision inversions occurred** in three clear boundary scenarios:
  - **C3 (24/7 operation + ample cash + management priority):** SaaS overtook IaaS (**54 vs. 50**).
  - **C6 (Severe IaaS maintenance/instability escalation):** Managed Service took the lead (**53 vs. 50**).
  - **C7 (Growth without dedicated seniority):** SaaS won clearly (**58 vs. 48**).

## 3. Risk Acceptance as Pragmatic Governance

Choosing IaaS meant consciously retaining operational risk in exchange for runway. The risk register prioritized three **High-Criticality** risks first:
- **Unavailability** → automated environment recreation scripts.
- **Data loss** → scheduled backup/export routines.
- **Security breach** → strict access & network configuration.

Crucially, the multidimensional analysis showed that most high-impact risks had **High Controllability** specifically because the team already had hands-on infrastructure seniority, and the primary impact pillar was **Schedule** (operational delay), not direct financial penalties.

## 4. The Preliminary MEAD Model

From these findings, the thesis proposes a preliminary **Structured Decision Support Model (MEAD)** — a cyclical governance loop that feeds **Requirements + Budget + Team Proficiency** into weighted selection, risk mitigation, and continuous monitoring.

Instead of mandating an automatic migration, MEAD defines **four re-evaluation triggers** (whose exact thresholds should be calibrated per organization):

1. **Operational Trigger (Person-Hour Cost):** When extra internal maintenance hours approach or exceed the monthly savings over SaaS or Managed Services.
2. **Impact Trigger (Materialized Risk):** When monthly downtime or incident frequency crosses organizational tolerance and slows engineering delivery.
3. **Financial Trigger (Cash Relief):** When new funding or revenue stability allows reducing the maximum weight placed on budget constraints.
4. **Commercial & Contractual Trigger (FinOps Extension):** When cloud pricing changes, unexpected egress/storage fees, licensing shifts, or SLA degradation alter the original cost baseline.

## Key Lessons Learned

- **Separate pass/fail qualifiers from discriminating criteria** before scoring a decision matrix.
- **Run risk analysis and sensitivity scenarios before executive sign-off**, not retroactively.
- **Keep governance lightweight in lean startups:** Post-deployment tracking showed formal manual tracking fades once incidents drop, so monitoring should rely on automated telemetry (billing alerts, uptime logs).

## Related Pages

- The fault-tolerant Rust virtual webcam I built to present this thesis live: [I Built a Fault-Tolerant Linux Webcam in Rust So My MBA Defense Wouldn't Drop](posts-phonecam-virtual-webcam-rust.html) ([phonecam project](projects-phonecam.html)).
- Full academic & career background on my [Resume](resume.html) and [About](about.html) pages.
- My undergraduate Computer Engineering thesis at FACENS: [Compiler With Fuzzy](projects-compiler-with-fuzzy.html).
- Behind the scenes of this site: [Welcome to My New Home on the Web](posts-welcome-to-my-new-home-on-the-web.html).
