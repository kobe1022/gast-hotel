# Hinweise zu SonarQube

## Start des Servers

Für eine statische Codeanalyse durch _SonarQube_ muss zunächst der
SonarQube-Server mit _Docker Compose_ als Docker-Container gestartet werden:

```shell
    # Windows:
    cd extras\compose\sonarqube
    # macOS/Linux:
    cd extras/compose/sonarqube

    docker compose up
```

## Passwort setzen

Wenn der Server zum ersten Mal gestartet wird, ruft man in einem Webbrowser die
URL `http://localhost:9000` auf. In der Startseite muss man sich einloggen und
verwendet dazu als Loginname `admin` und ebenso als Password `admin`. Danach
wird man weitergeleitet, um das initiale Passwort zu ändern.

## Token generieren

Nun wählt man in der Webseite rechts oben das Profil über _MyAccount_ aus und
klickt auf den Menüpunkt _Security_ links. Im Abschnitt _Generate Tokens_ macht
man nun die folgende Eingaben:

- _Name_: z.B. gast-hotel
- _Type_: _Global Analysis Token_ auswählen
- _Expires in_: z.B. _90 days_ auswählen

Abschließend klickt man auf den Button _Generate_.

## Token und Scanner einrichten

Den generierten Token trägt man _nicht_ in eine Datei ein, sondern setzt ihn als
Umgebungsvariable `SONAR_TOKEN`. Das Skript `scripts\sonar-scanner.mts` findet den Scanner über
die Umgebungsvariable `SONAR_SCANNER_HOME` (Verzeichnis mit dem Unterordner `bin`); ohne diese
Variable muss `sonar-scanner` im `PATH` stehen.

```shell
$env:SONAR_TOKEN = '<Token>'
$env:SONAR_SCANNER_HOME = '<Verzeichnis des Scanners>'
```

## Scanner

Nachdem der Server gestartet ist, wird der SonarQube-Scanner in einer zweiten
PowerShell mit `pnpm run sonar` gestartet. Das Resultat kann dann in der
Webseite des zuvor gestarteten Servers über die URL `http://localhost:9000`
inspiziert werden. Falls es dabei zu einem Fehler kommt, kann man auch direkt
`C:\Users\<MY__USER>\.sonar\native-sonar-scanner\sonar-scanner-...\bin\sonar-scanner`
aufrufen.

## Herunterfahren des Servers

Abschließend wird der oben gestartete Server heruntergefahren.

```shell
    cd extras\compose\sonarqube
    docker compose down
```
