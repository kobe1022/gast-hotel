#!/bin/sh
# Selbstsigniertes Zertifikat fuer TLS mit PostgreSQL erzeugen (nur beim ersten Start).
# Der private Schluessel bleibt im Docker-Volume und gelangt nicht ins Repository.
set -eu

if [ -f /tls/server.key ] && [ -f /cert/server.crt ]; then
    echo 'TLS-Zertifikat ist bereits vorhanden'
    exit 0
fi

openssl req -x509 -newkey rsa:4096 -sha256 -nodes -days 365 \
    -subj /CN=postgres \
    -addext 'subjectAltName=DNS:postgres,DNS:localhost,IP:127.0.0.1' \
    -keyout /tls/server.key -out /tls/server.crt

cp /tls/server.crt /cert/server.crt
chmod 600 /tls/server.key
chmod 644 /tls/server.crt /cert/server.crt
chown postgres:postgres /tls/server.key /tls/server.crt
echo 'TLS-Zertifikat wurde erzeugt'
