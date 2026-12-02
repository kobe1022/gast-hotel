# Hinweise zu Mailpit

_Mailpit_ ist ein Mailserver für die Entwicklung: Er nimmt Emails per SMTP an und
verschickt sie nicht weiter, sondern zeigt sie in einer Weboberfläche an. Nach dem
Anlegen eines Gastes (`POST /gast`) schickt der Server eine Willkommensmail an die
E-Mail-Adresse des Gastes.

## Mailpit starten

Die Daten der eingegangenen Emails liegen im Docker Volume `mailpit`, das beim ersten
Start automatisch angelegt wird.

```shell
cd extras/compose/mailpit
docker compose up
```

Der Server schickt die Emails an `localhost:1025`, so steht es im Abschnitt `[mail]`
in `src/config/config.toml`. Mit `enabled = false` in diesem Abschnitt wird der
Mailversand ausgeschaltet. Ist Mailpit nicht gestartet, wird nur eine Warnung
protokolliert, das Anlegen des Gastes funktioniert trotzdem.

## Weboberfläche

Die eingegangenen Emails erscheinen im Webbrowser unter <http://localhost:8025>.

## Beenden

```shell
docker compose down
```

Mit `docker volume rm mailpit` werden auch die gespeicherten Emails gelöscht.
