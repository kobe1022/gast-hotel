import axios from 'axios';
import { baseURL } from '../constants.mts';
import https from 'node:https';

// Selbst-signiertes Zertifikat (siehe ReadMe.md): TLS-Pruefung fuer den Testclient
// abschalten. Der Server erlaubt zusaetzlich zu HTTP/2 auch HTTP/1.1 (allowHTTP1 in
// src/index.mts), deshalb reicht axios ohne eigene HTTP/2-Konfiguration.
export const client = axios.create({
    baseURL,
    httpsAgent: new https.Agent({ rejectUnauthorized: false }),
    // 404 usw. nicht als Exception werfen, sondern als normale Response behandeln
    validateStatus: () => true,
});
