import { describe, expect, test, vi } from 'vitest';
import { readCertificate } from './db-certificate.mts';

describe('readCertificate', () => {
    test('liest eine vorhandene Datei', async () => {
        // when
        const result = await readCertificate(new URL(import.meta.url));

        // then
        expect(result).toContain('readCertificate');
    });

    test('liefert bei fehlender Datei eine leere Liste', async () => {
        // given
        const warn = vi.spyOn(console, 'warn').mockReturnValue();

        // when
        const result = await readCertificate(new URL('fehlt.crt', import.meta.url));

        // then
        expect(result).toStrictEqual([]);
        expect(warn).toHaveBeenCalledOnce();
        warn.mockRestore();
    });
});
