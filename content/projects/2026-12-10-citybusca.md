---
language: en
title: CityBusca
slug: citybusca
date: 2026-11-25
tags: android, java, jsp, axis2, facens
description: Public transit app for Sorocaba - an Android client plus a Java JSP/Axis2 SOAP server - built in 2011-2012 as a scientific initiation at FACENS (originally SoroBus), now published with sanitized history.
extra:
  language: Java
  repo_url: https://github.com/rodvieirasilva/citybusca
  image: static/projects/citybusca.png
  technologies: ["Java", "Android", "JSP", "Axis2", "Google Maps", "XML"]
  featured: false
---

**CityBusca** (originally **SoroBus**) is a public transit app for Sorocaba: an Android app for riders and a Java server that serves the bus data. I built it in 2011-2012 as a **scientific initiation project at FACENS**.

## What It Does

- **Android app (`CityBUSca`):** bus lines, schedules, itineraries, transfers between lines, map view, an alarm to wake you before your stop, and bike-parking info.
- **Java server (`CityBuscaServer`):** JSP pages plus an Axis2 SOAP web service exposing the transit models (stops, bikes, bike racks).
- **XML data:** `DBBUS.xml` (cities, terminals, companies, schedules) and `BUSConf.xml` (city configuration).

## Highlights

- Built in the Eclipse ADT era, with a SOAP server, an Android client and Google Maps integration.
- Eight Eclipse projects: the app, the server, and reusable widgets (drag-and-drop list, file dialog, slider drawer, generic importer).
- Republication kept all 128 original SVN commits but replaced embedded Google Maps API keys with placeholders and removed compiled artifacts from history.

## Related Post

- [CityBusca: an Android Transit App and a Java Server from My 2011 Scientific Initiation](posts-citybusca-scientific-initiation-android.html)
