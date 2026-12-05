#!/usr/bin/env node
// Aufruf:   pnpm run asciidoctor
// Die PlantUML-Diagramme werden ueber Kroki (https://kroki.io) gerendert, dafuer
// ist eine Internet-Verbindung notwendig.

import { Extensions, convertFile, getVersion } from '@asciidoctor/core';
import { join } from 'node:path';
import { register } from 'asciidoctor-kroki';
import url from 'node:url';

console.log(`Asciidoctor.js ${getVersion()}`);

const registry = Extensions.create();
register(registry);

const options = {
    safe: 'safe',
    attributes: { linkcss: true },
    base_dir: 'extras/doc',
    to_dir: 'html',
    mkdirs: true,
    extension_registry: registry,
};
await convertFile(join('extras', 'doc', 'projekthandbuch.adoc'), options);

const basedir = url.fileURLToPath(new URL('.', import.meta.url));
console.log(`HTML-Datei ${join(basedir, '..', 'extras', 'doc', 'html', 'projekthandbuch.html')}`);
