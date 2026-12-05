# Hinweise zum Monitoring mit Prometheus und Grafana

## Inhalt

- [Vorbereitung](#vorbereitung)
- [Server-Endpunkt für Prometheus](#server-endpunkt-für-prometheus)
- [Prometheus](#prometheus)
- [Grafana](#grafana)

## Vorbereitung

Das Verzeichnis `extras\compose\prometheus-grafana\prometheus-data` muss existieren, und
im Verzeichnis `extras\compose\prometheus-grafana` muss die _leere_ Datei `grafana.db`
angelegt sein. `grafana.db` und der Inhalt von `prometheus-data` werden nicht
eingecheckt:

```shell
    cd extras\compose\prometheus-grafana
    New-Item grafana.db
    docker compose up
```

Der Appserver läuft entweder mit `pnpm start` auf dem Rechner oder als Container
(`extras/compose/gast`). Mit `node scripts/generate-load.mts` werden laufend Anfragen
erzeugt.

## Server-Endpunkt für Prometheus

`https://localhost:3000/prometheus` liefert die Metriken: Standardwerte (CPU, Speicher),
`http_requests_total` und `http_request_duration_seconds` je Methode, Pfad und
Statuscode.

## Prometheus

Unter <http://localhost:9090> z.B. den Ausdruck `http_request_duration_seconds_bucket`
ausführen. Ob der Appserver erreicht wird, zeigt <http://localhost:9090/targets>.

## Grafana

Unter <http://localhost:3333> ist keine Anmeldung nötig (anonym mit der Rolle `Admin`,
deshalb nur auf dem eigenen Rechner erreichbar). Die Datenquelle Prometheus und das
Dashboard _gast-hotel_ mit Anfragen pro Sekunde sowie durchschnittlicher und
95%-Antwortzeit werden beim Start eingerichtet. Weitere Dashboards kann man importieren,
z.B. mit der ID `11159` (Node.js Application Dashboard).
