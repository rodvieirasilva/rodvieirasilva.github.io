---
language: en
stream: posts
title: "CityBusca: an Android Transit App and a Java Server from My 2011 Scientific Initiation"
slug: citybusca-scientific-initiation-android
date: 2026-12-10
tags: android, java, facens, scientific-initiation, retro
description: Revisiting CityBusca (originally SoroBus) - an Android app and a Java SOAP server for Sorocaba's buses, built during a scientific initiation at FACENS in 2011-2012 and now republished on GitHub with sanitized history.
---

In 2011, while studying Computer Engineering at FACENS, I joined a scientific initiation project about public transport in Sorocaba. The result was **SoroBus** - later renamed **CityBusca** - an Android app for riders backed by a Java server. Fourteen years later I republished it on GitHub: [rodvieirasilva/citybusca](https://github.com/rodvieirasilva/citybusca).

![CityBusca Android splash screen](/static/posts/citybusca/splash.gif)

*The original Android splash screen, still animated after all these years.*

## The hard problem was the data

The bus system had hundreds of lines, and the information lived on the operator's website: HTML tables, one page per line, no API, no JSON, nothing a phone could consume. So the project had two halves. The first was a desktop importer that scraped the operator's pages and turned them into a local database. The second was the Android app that read that database and showed a rider what they needed: which line, what time, where it goes, where it connects, and when to get off.

The importer (`ImportacaoGenerica`) is a Java Swing application that reads CSV tables exported from the operator's data and also fetches the schedule pages directly with `URL.openStream()`. To extract fields from the HTML it uses a helper called `mStringEntreStringRF` - "string between markers" - because that is what we had in 2011. It reads the company name between `cia: ` and `</p>`, the line description between `</b></span><b> - ` and `|`, and so on, and writes everything into `DBBUS.xml`.

I still smile at that: XML as a database, a schema I designed myself, and a Windows path hardcoded in the importer source (`D:\Projetos\CityBUSca\Doc\TabelasUrbes\...`). It was not elegant, but it worked, and it taught me the thing that still matters: when there is no API, you read the page.

## The app

`CityBUSca` is an Eclipse ADT Android app, and the UI is a set of tabs that would feel familiar to anyone who used Android in 2012:

- **Main** - search a line with autocomplete, and reorder your favourites by dragging them.
- **Day tabs** - weekday, Saturday and Sunday schedules, because the timetable changes completely depending on the day.
- **Line detail** - itinerary, terminals, and the integration list.
- **Integration** - the feature I still like most: for a chosen line, it finds every transfer where that line is the origin or the destination, and shows what connects to what, in both directions.
- **Places** - bike racks and bike parking, with the map view.

Under it all there are models for cities, terminals, companies, lines, routes, stops, holidays, days, times, transfers, favourites, legends and bikes - eighteen classes in a hand-written data layer over the XML. And a few reusable widgets that lived as separate Eclipse projects: a drag-and-drop list, a file dialog, a slider drawer and the generic importer.

The alarm deserves an honest paragraph. It does not calculate when you should wake up. `AlarmeControle` opens the phone's own clock app, trying the known packages of HTC, stock Android, Motorola, Sony Ericsson and Samsung one by one until one of them exists. In 2012 that was the pragmatic way to get a reliable alarm on a fragmented platform - the same fragmentation that makes "just use the system API" sound funny today.

The map is a `MapActivity` with a Google Maps v1 key pasted into the layout XML. It shows a map. The interesting logic was never there.

## The server was the academic half

`CityBuscaServer` is a Java web app: JSP pages and an Axis2 SOAP service. The models are there - `Ponto`, `Bicicleta`, `Bicicletario` - and so is a `HelloWS` that echoes a name.

And here is the honest part: the SOAP service was mostly a stub. `WSCityBusca.getPontosProximos` returns five hardcoded points called "Hospital", and it passes `longitude` twice - once as latitude. The real data always came from the XML; the server was the part the academic project expected us to demonstrate. I left it exactly as it was, because that is what the project was. The app in the hand and the service in the browser were two different levels of finished.

## The stack of 2011

Eclipse ADT, the Android SDK of the time, Ant instead of Gradle, ksoap2 for SOAP, Axis2 on Tomcat, Google Maps for Android v1, and XML files as the database. The Android app shipped with a `libs/` folder full of jars and no dependency manager - which is exactly what the era looked like.

The commit messages are a time capsule. One of them says "Se alguém estiver ouvindo isso. Adicionei os projetos principais e os diagramas." ("If anyone is listening to this..."), written at 2 a.m. in January 2012. Another one is just "Se exister alguem aih." I was, apparently, coding alone and talking to the void. Reading them now is both funny and a little touching - the project was real enough to keep me awake, but there was no one on the other side of the commit log.

## Publishing it in 2026

The code lived in an SVN repository on Assembla. I kept all **128 original commits** and rewrote the history to remove the embedded Google Maps API keys (now `YOUR_API_KEY` placeholders) and the compiled artifacts (`.class`, `bin/`, `gen/`). The repository now has a README, mise tasks, a Gitleaks scan and a CI workflow.

The splash GIF comes from the repository's own drawable resources - the app itself needs an Android SDK from 2012 to run, which is a museum piece I did not want to resurrect.

## Why it matters

It was my first Android project (though not my first client-server one) and my first project with data that was not a school exercise. Most of the code is dated today - but the questions were the ones I still deal with: where does the data live, how do the app and the server talk, and how do you fit a map, a database and a bus schedule into a 2011 phone.

The answer, as usual, was: you cheat a little, you cache a lot, and you ship.

## Related Pages

- Project: [CityBusca](projects-citybusca.html)
- Another blast from the past: [XDEvolution, my technical school TCC](posts-xdevolution-technical-school-tcc.html)
- [My resume](resume.html)
