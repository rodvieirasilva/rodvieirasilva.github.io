---
language: en
stream: posts
title: "CityBusca: an Android Transit App and a Java Server from My 2011 Scientific Initiation"
slug: citybusca-scientific-initiation-android
date: 2026-12-10
tags: android, java, facens, scientific-initiation, retro
description: Revisiting CityBusca (originally SoroBus) - an Android app and a Java SOAP server for Sorocaba's buses, built during a scientific initiation at FACENS in 2011-2012 and now republished on GitHub with sanitized history.
---

In 2011, during my Computer Engineering degree at FACENS, I joined a scientific initiation project about public transportation in Sorocaba. The result was **SoroBus** - later renamed **CityBusca** - an Android app for riders backed by a Java server with the bus data. Fourteen years later, I republished it on GitHub: [rodvieirasilva/citybusca](https://github.com/rodvieirasilva/citybusca).

![CityBusca Android splash screen](/static/posts/citybusca/splash.gif)

*The original Android splash screen, still animated after all these years.*

## What It Was

- **Android app:** activities for lines, day-by-day schedules, itinerary, transfers between lines, map view, an alarm to wake you before your stop, and bike-parking information.
- **Java server:** JSP pages plus an Axis2 SOAP web service, with models for bus stops, bikes and bike racks.
- **XML data layer:** `DBBUS.xml` with cities, terminals, companies and schedules, and `BUSConf.xml` with per-city configuration.
- **Eight Eclipse projects,** including the reusable widgets I kept with the app: a drag-and-drop list, a file dialog, a slider drawer and a generic importer.

## The Stack of 2011

Eclipse ADT, the Android SDK of the time, Axis2 for SOAP, JSP on Tomcat, Google Maps for Android (v1 API, with the key pasted into the layout XML) and XML files as the database. No Gradle - Ant and Eclipse handled the build.

## Publishing It in 2026

The code lived in an SVN repository on Assembla. I kept all **128 commits** and rewrote the history to remove the embedded Google Maps API keys (now `YOUR_API_KEY` placeholders) and the compiled artifacts (`.class`, `bin/`, `gen/`). The repository now has a README, mise tasks, a Gitleaks scan and a CI workflow.

## Why It Matters

It was my first Android app project (though not my first client-server one) and my first with data that wasn't a school exercise. Most of the code is dated today - but the questions were the same ones I still deal with: where does the data live, how do the app and the server talk, and how do you fit a map, a database and a bus schedule into a 2011 phone.

## Related Pages

- Project: [CityBusca](projects-citybusca.html)
- Another blast from the past: [XDEvolution, my technical school TCC](posts-xdevolution-technical-school-tcc.html)
