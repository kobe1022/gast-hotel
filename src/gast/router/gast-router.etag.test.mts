import { GastDTO, type GastSelect } from '../service/gast-dto.mts';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { app } from '../../app.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { findByIdMock, mockedService } = vi.hoisted(() => {
    const findById = vi.fn<(...args: unknown[]) => Promise<unknown>>();
    return { findByIdMock: findById, mockedService: { findById, find: vi.fn() } };
});

// vi.mock() bewirkt Hoisting
vi.mock(
    import('../service/gast-service.mts'),
    () => mockedService as unknown as typeof import('../service/gast-service.mts'),
);

const ID = 1000;
const OK = 200;
const NOT_MODIFIED = 304;
const VERSION = 3;

const gastSelect: Readonly<GastSelect> = {
    id: ID,
    version: VERSION,
    vorname: 'Alexander',
    nachname: 'Nagel',
    email: 'alexander.nagel@acme.com',
    treuestufe: 3,
    hasNewsletter: true,
    geburtsdatum: '1990-01-02',
    homepage: 'https://acme.com',
    username: 'anagel',
    erzeugt: new Date('2026-01-01T10:00:00'),
    aktualisiert: new Date('2026-01-01T10:00:00'),
};

describe('GET /gast/:id mit ETag', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        findByIdMock.mockResolvedValue(new GastDTO(gastSelect));
    });

    test('200 mit ETag', async () => {
        // when
        const response = await app.request(`/gast/${ID}`);

        // then
        expect(response.status).toBe(OK);
        expect(response.headers.get('ETag')).toMatch(/^(?:W\/)?"3"$/u);
    });

    test.each(['"3"', 'W/"3"'])('304 bei If-None-Match %s', async (etag) => {
        // when
        const response = await app.request(`/gast/${ID}`, { headers: { 'If-None-Match': etag } });

        // then
        expect(response.status).toBe(NOT_MODIFIED);
    });

    test('200 bei veraltetem If-None-Match', async () => {
        // when
        const response = await app.request(`/gast/${ID}`, { headers: { 'If-None-Match': '"2"' } });

        // then
        expect(response.status).toBe(OK);
    });
});
