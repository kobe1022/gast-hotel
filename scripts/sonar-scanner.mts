// Aufruf:   node .\scripts\sonar-scanner.mts
//
// Umgebungsvariablen:
//   SONAR_TOKEN        Token aus SonarQube (siehe extras/compose/sonarqube/ReadMe.md)
//   SONAR_SCANNER_HOME Verzeichnis des Scanners mit dem Unterordner "bin"; ohne die Variable
//                      muss "sonar-scanner" im PATH stehen

import { exec } from 'node:child_process';
import { platform } from 'node:os';
import process from 'node:process';
import { resolve } from 'node:path';

if (process.env['SONAR_TOKEN'] === undefined) {
    console.error('Die Umgebungsvariable SONAR_TOKEN fehlt.');
    process.exit(1);
}

// https://nodejs.org/api/os.html#osplatform
const baseScript = platform() === 'win32' ? 'sonar-scanner.bat' : 'sonar-scanner';
const scannerHome = process.env['SONAR_SCANNER_HOME'];
const script = scannerHome === undefined ? baseScript : resolve(scannerHome, 'bin', baseScript);
console.log(`script=${script}`);
console.log('');

// https://nodejs.org/api/child_process.html#spawning-bat-and-cmd-files-on-windows
// oxlint-disable-next-line promise/prefer-await-to-callbacks no-unused-vars
exec(`"${script}"`, (err, stdout, _) => {
    if (err) {
        console.error(err);
        return;
    }
    console.log(stdout);
});
