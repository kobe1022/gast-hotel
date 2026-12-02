/**
 * Das Modul besteht aus der Funktion {@linkcode createBaseUrl} für den
 * Location-Header bei POST.
 * @packageDocumentation
 */

import { type HonoRequest } from 'hono';

export const idPattern = /^[1-9]\d{0,10}$/u;

export const createBaseUrl: (req: HonoRequest) => string = (req: HonoRequest) => {
    const { url } = req;
    // Query-String entfernen, falls vorhanden
    let baseUrl = url.includes('?') ? url.slice(0, url.lastIndexOf('?')) : url;

    // ID entfernen, falls der Pfad damit endet
    const indexLastSlash = baseUrl.lastIndexOf('/');
    if (indexLastSlash > 0) {
        const idStr = baseUrl.slice(indexLastSlash + 1);
        if (idPattern.test(idStr)) {
            baseUrl = baseUrl.slice(0, indexLastSlash);
        }
    }

    return baseUrl;
};
