#!/bin/sh
# Selbstsigniertes Zertifikat fuer HTTPS des Appservers erzeugen (nur beim ersten Start)
set -eu

if [ -f /tls/key.pem ] && [ -f /tls/certificate.crt ]; then
    echo 'TLS-Zertifikat ist bereits vorhanden'
    exit 0
fi

openssl req -x509 -newkey rsa:4096 -sha256 -nodes -days 365 \
    -subj /CN=localhost \
    -addext 'subjectAltName=DNS:localhost,DNS:gast,IP:127.0.0.1' \
    -keyout /tls/key.pem -out /tls/certificate.crt

chmod 400 /tls/key.pem
chmod 444 /tls/certificate.crt
# Benutzer des Laufzeit-Images
chown 65532:65532 /tls/key.pem /tls/certificate.crt
echo 'TLS-Zertifikat wurde erzeugt'
