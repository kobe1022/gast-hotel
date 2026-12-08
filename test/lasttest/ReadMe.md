# Hinweise zu Lasttests mit k6

## k6 vs. Node und Webbrowser

_k6_ ist weder _Node_ noch ein _Webbrowser_, d.h. es gibt keine Unterstützung für z.B.
die Node-Module `os` oder `fs` und das `window`-Objekt.

## Start des zu testenden Applikationsservers

PostgreSQL und Keycloak müssen laufen und der Appserver mit `populate = true` in `config.toml`, weil
zu Beginn des Lasttests die DB neu geladen wird. Um die Ergebnisse nicht durch viele
Logausgaben zu verfälschen, sollten in `src/config/config.toml` der Log-Level `debug`
und das "Pretty Printing" abgeschaltet werden.

## expect aus k6-jslib-testing

Für Assertions wird die Funktion `expect` aus
https://github.com/grafana/k6-jslib-testing importiert; k6 lädt sie beim Start aus dem
Internet.

## TypeScript

Das Skript `script.ts` ist in TypeScript implementiert. k6 entfernt zur Laufzeit nur die
Typen, es findet keine Typprüfung statt.

## Aufruf

```shell
    pnpm run k6
```

## http_req_failed

`http_req_failed` zählt alle Statuscodes 4xx und 5xx. Das Szenario
`get_nachname_nicht_vorhanden` erwartet bewusst 404 und taucht deshalb dort auf.

## Ergebnis

Lauf vom 05.12.2026 auf einem Entwicklungsrechner (Windows 11, Server mit `pnpm start`,
Log-Level `debug`, PostgreSQL und Keycloak als Container), 30 Sekunden mit bis zu 68
virtuellen Usern. Alle Assertions waren erfolgreich. Die Quote bei `http_req_failed` sind
die erwarteten 404.

```text
http_req_duration..............: avg=23.74ms min=405µs med=9.9ms   max=587.62ms p(90)=28.13ms p(95)=52.93ms
{ expected_response:true }...: avg=24.45ms min=405µs med=10.04ms max=587.62ms p(90)=28.96ms p(95)=54.46ms
http_req_failed................: 4.36%  80 out of 1833
http_reqs......................: 1833   59.147925/s
iterations.....................: 1772   57.179554/s
vus_max........................: 68     min=68         max=68
```
