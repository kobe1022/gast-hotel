// Aufruf:      node scripts\dependency-check.mts
//              node scripts\dependency-check.mts --noupdate   (ohne Aktualisierung der NVD-Daten)
//
// Umgebungsvariablen:
//   DEPENDENCY_CHECK_HOME  Verzeichnis von OWASP Dependency Check mit dem Unterordner "bin";
//                          ohne die Variable muss "dependency-check" im PATH stehen
//   DEPENDENCY_CHECK_DATA  Verzeichnis fuer die NVD-Daten (optional)
//   NVD_API_KEY            API Key von https://nvd.nist.gov/developers/request-an-api-key
//                          (optional, ohne Key dauert die Aktualisierung der Daten sehr lange)
//
// ggf. z.B.    pnpm why hono

import { exec } from 'node:child_process';
import { platform } from 'node:os';
import process from 'node:process';
import { resolve } from 'node:path';

const project = 'gast-hotel';

// https://nodejs.org/api/os.html#osplatform
const baseScript = platform() === 'win32' ? 'dependency-check.bat' : 'dependency-check.sh';
const home = process.env['DEPENDENCY_CHECK_HOME'];
const script = home === undefined ? baseScript : resolve(home, 'bin', baseScript);
console.log(`script=${script}`);

const nvdApiKey = process.env['NVD_API_KEY'];
const dataDir = process.env['DEPENDENCY_CHECK_DATA'];
const suppressionPath = resolve('scripts', 'dependency-check-suppression.xml');
const reportPath = '.';
// weitere Optionen von der Kommandozeile, z.B. --noupdate (argv[0] ist node, argv[1] das Skript)
const anzahlNodeArgumente = 2;
const extra = process.argv.slice(anzahlNodeArgumente).join(' ');

const options = `--project ${project} `.concat(
    nvdApiKey === undefined ? '' : `--nvdApiKey ${nvdApiKey} `,
    dataDir === undefined ? '' : `--data "${dataDir}" `,
    `--scan . --suppression "${suppressionPath}" `,
    `--out ${reportPath} `,
    // https://jeremylong.github.io/DependencyCheck/dependency-check-cli/arguments.html
    // dependency-check.bat --advancedHelp
    '--nodeAuditSkipDevDependencies ',
    '--nodePackageSkipDevDependencies ',
    '--disableArchive ',
    '--disableAssembly ',
    '--disableAutoconf ',
    '--disableBundleAudit ',
    '--disableCarthageAnalyzer ',
    '--disableCentral ',
    '--disableCentralCache ',
    '--disableCmake ',
    '--disableCocoapodsAnalyzer ',
    '--disableComposer ',
    '--disableCpan ',
    '--disableDart ',
    '--disableGolangDep ',
    '--disableGolangMod ',
    '--disableJar ',
    '--disableMavenInstall ',
    '--disableMSBuild ',
    '--disableNugetconf ',
    '--disableNuspec ',
    '--disableOssIndex ',
    '--disablePip ',
    '--disablePipfile ',
    // pnpm audit laeuft separat (siehe ReadMe); Java kann pnpm.cmd unter Windows nicht starten
    '--disablePnpmAudit ',
    '--disablePoetry ',
    '--disablePyDist ',
    '--disablePyPkg ',
    '--disableRubygems ',
    '--disableSwiftPackageManagerAnalyzer ',
    '--disableSwiftPackageResolvedAnalyzer ',
    '--disableYarnAudit ',
    extra,
);
// Der API Key wird nicht ausgegeben
console.log(`options=${options.replace(/--nvdApiKey \S+/u, '--nvdApiKey ***')}`);
console.log('');

// https://nodejs.org/api/child_process.html#spawning-bat-and-cmd-files-on-windows
// Die Ausgabe ist laenger als der Standardpuffer von 1 MB
const maxBuffer = 52_428_800;
// oxlint-disable-next-line promise/prefer-await-to-callbacks
exec(`"${script}" ${options}`, { maxBuffer }, (err, stdout) => {
    console.log(stdout);
    if (err) {
        console.error(err);
        process.exitCode = 1;
    }
});
