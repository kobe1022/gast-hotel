// Aufruf: pnpm run asciidoctor
// Erzeugt extras/doc/html/projekthandbuch.html aus extras/doc/projekthandbuch.adoc.
// Die eingebundenen .plantuml-Diagramme werden ueber Kroki (https://kroki.io)
// gerendert, dafuer ist eine Internet-Verbindung notwendig.

import { Extensions, convertFile } from '@asciidoctor/core';
import { fileURLToPath } from 'node:url';
import { register } from 'asciidoctor-kroki';

const docDir = new URL('../extras/doc/', import.meta.url);
const adocPath = fileURLToPath(new URL('projekthandbuch.adoc', docDir));
const outDir = fileURLToPath(new URL('html/', docDir));

const registry = Extensions.create();
register(registry);

await convertFile(adocPath, {
    to_dir: outDir,
    mkdirs: true,
    standalone: true,
    extension_registry: registry,
});

console.log(`Projekthandbuch erzeugt: ${outDir}`);
