# Bewertung Dependency Check

## Lauf vom 03.12.2026

| Punkt                      | Ergebnis                                   |
| -------------------------- | ------------------------------------------ |
| OWASP Dependency Check     | Version 13.0.0, Aufruf mit `--noupdate`    |
| Stand der NVD-Daten        | 30.10.2026                                 |
| untersuchte Dateien        | 21358 (6111 unterschiedliche)              |
| verwundbare Abhaengigkeiten | 0                                          |
| unterdrueckte Funde        | 0                                          |
| `pnpm audit`               | keine bekannten Luecken                    |
| `docker scout cves`        | Image `gast-hotel:local`: 0 Luecken        |

## Bewertung

Es gibt keine Funde, deshalb ist die Suppression-Datei leer und es ist keine
Massnahme noetig.

## Einschraenkungen

- Die NVD-Daten waren beim Lauf rund fuenf Wochen alt. Neuere Eintraege der NVD
  sind in diesem Bericht nicht enthalten. `pnpm audit` und Docker Scout wurden mit
  aktuellem Stand ausgefuehrt.
- Dependency Check wertet bei Node-Projekten die Datei `package-lock.json` aus, die
  es mit pnpm nicht gibt. Die Pakete aus `pnpm-lock.yaml` werden deshalb zusaetzlich
  mit `pnpm audit` geprueft.

Der HTML-Bericht (`dependency-check-report.html`) ist gross und wird nicht
eingecheckt. Er entsteht mit `node scripts/dependency-check.mts` neu, siehe ReadMe.
