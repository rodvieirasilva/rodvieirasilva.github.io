---
language: en
title: CityBusca
slug: citybusca
date: 2026-11-25
tags: android, java, jsp, axis2, facens
description: Public transit app for Sorocaba - an Android client plus a Java JSP/Axis2 SOAP server - built in 2011-2012 as a scientific initiation at FACENS (originally SoroBus), now published with sanitized history.
extra:
  archived: true
  since: "2011"
  language: Java
  repo_url: https://github.com/rodvieirasilva/citybusca
  image: static/projects/citybusca.png
  technologies: ["Java", "Android", "JSP", "Axis2", "Google Maps", "XML"]
  featured: false
---

**CityBusca** (originally **SoroBus**) is a public transit app for Sorocaba: an Android app for riders and a Java server that serves the bus data. I built it in 2011-2012 as a **scientific initiation project at FACENS**.

## What It Does

- **Android app (`CityBUSca`):** line search with autocomplete, weekday/Saturday/Sunday schedules, itineraries, transfers between lines, map view, an alarm hand-off and bike-parking info - plus draggable favourites.
- **Java server (`CityBuscaServer`):** JSP pages and an Axis2 SOAP web service exposing the transit models (stops, bikes, bike racks).
- **XML data layer:** `DBBUS.xml` (cities, terminals, companies, schedules) and `BUSConf.xml` (city configuration), fed by a desktop importer that scraped the operator's HTML timetable pages.

## Under the Hood

- Eclipse ADT era: Ant instead of Gradle, ksoap2 for SOAP, Axis2 on Tomcat, Google Maps v1 and XML files as the database.
- Reusable Eclipse library projects: a drag-and-drop list, a file dialog, a slider drawer and the generic importer.
- The republication kept all **128 original SVN commits**, replaced the embedded Google Maps API keys with `YOUR_API_KEY` placeholders, removed compiled artifacts from history, and added a README, mise tasks, Gitleaks and CI.

## Related Post

- [CityBusca: an Android Transit App and a Java Server from My 2011 Scientific Initiation](posts-citybusca-scientific-initiation-android.html)
- [My resume](resume.html)
