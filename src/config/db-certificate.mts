import { readFile } from 'node:fs/promises';

/**
 * Das Zertifikat des DB-Servers lesen.
 * @param url Pfad zur PEM-Datei
 * @returns Inhalt der Datei oder eine leere Liste, falls sie fehlt. Dann
 * schlägt erst der Verbindungsaufbau fehl, z.B. nicht aber ein Unit-Test.
 */
export const readCertificate = async (url: URL): Promise<string | string[]> => {
    try {
        return await readFile(url, 'utf8');
    } catch {
        console.warn(`Zertifikat fuer die DB fehlt: ${url.pathname}`);
        return [];
    }
};
