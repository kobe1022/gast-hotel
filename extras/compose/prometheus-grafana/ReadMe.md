# Monitoring mit Prometheus und Grafana

Aaron Stief

## Inhalt

- [Voraussetzung](#voraussetzung)
- [Start](#start)
- [Prometheus](#prometheus)
- [Grafana](#grafana)

## Voraussetzung

Der Appserver muss bereits als Container laufen, siehe
`extras/compose/gast/ReadMe.md`. Das Netzwerk `acme-network` wird von dort
benutzt und hier nur noch angebunden (`external: true`).

## Start

```shell
    # Windows
    cd extras\compose\prometheus-grafana
    # macOS
    cd extras/compose/prometheus-grafana

    docker compose up
```

## Prometheus

Der Server exportiert unter `/metrics` seine Metriken (Standard-Metriken wie
CPU und Speicher sowie `http_request_duration_seconds` für Anfragen und
Antwortzeiten, je Methode, Pfad und Statuscode). Prometheus holt sie alle 5
Sekunden von `https://gast:3000/metrics` ab (selbstsigniertes Zertifikat,
deshalb `insecure_skip_verify`).

Oberfläche: <http://localhost:9090>. Unter "Status" > "Targets" sieht man, ob
der Server erreichbar ist.

## Grafana

Oberfläche: <http://localhost:3001>, Anmeldung `admin`/`admin` (nur für die
lokale Demo, siehe `GF_SECURITY_ADMIN_PASSWORD` in `compose.yml`).

Die Datenquelle (Prometheus) und ein Dashboard "gast-hotel" mit Anfragen pro
Sekunde sowie durchschnittlicher und 95%-Antwortzeit werden beim Start
automatisch eingerichtet (`grafana-datasources/`, `grafana-dashboards/`), es
sind keine manuellen Schritte in der Oberfläche nötig.
