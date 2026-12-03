import {
    EmailExistsError,
    NotFoundError,
    VersionInvalidError,
    VersionOutdatedError,
} from './errors.mts';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { type GastUpdateType } from '../validation/gast-validation.mts';
import { update } from './gast-write-service.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { selectMock, fromMock, whereMock, limitMock, updateMock, setMock, returningMock } =
    vi.hoisted(() => {
        return {
            selectMock: vi.fn<(...args: unknown[]) => unknown>(),
            fromMock: vi.fn<(...args: unknown[]) => unknown>(),
            whereMock: vi.fn<(...args: unknown[]) => unknown>(),
            limitMock: vi.fn<(...args: unknown[]) => Promise<unknown>>(),

            updateMock: vi.fn<(...args: unknown[]) => unknown>(),
            setMock: vi.fn<(...args: unknown[]) => unknown>(),
            returningMock: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
        };
    });

// vi.mock() bewirkt Hoisting
vi.mock(import('../../config/db.mts'), () => {
    return {
        db: {
            select: selectMock,
            update: updateMock,
        } as unknown as typeof import('../../config/db.mts').db,
    };
});

const ID = 1000;
const VERSION_DB = 2;
const gastUpdate: GastUpdateType = {
    vorname: 'Alexander',
    nachname: 'Nagel',
    email: 'alexander.nagel@acme.com',
    treuestufe: 4,
    hasNewsletter: false,
    geburtsdatum: '1990-01-02',
};

// oxlint-disable-next-line max-lines-per-function
describe('gast-write-service: update', () => {
    beforeEach(() => {
        vi.resetAllMocks();

        // 1. findVersionById, 2. Pruefung der E-Mail-Adresse: select -> from -> where -> limit
        selectMock.mockReturnValue({ from: fromMock });
        fromMock.mockReturnValue({ where: whereMock });
        whereMock.mockReturnValue({ limit: limitMock });

        // UPDATE: update -> set -> where -> returning
        updateMock.mockReturnValue({ set: setMock });
        setMock.mockReturnValue({ where: whereMock });
    });

    test('aktuelle Version', async () => {
        // given
        limitMock.mockResolvedValueOnce([{ version: VERSION_DB }]).mockResolvedValueOnce([]);
        whereMock
            .mockReturnValueOnce({ limit: limitMock })
            .mockReturnValueOnce({ limit: limitMock })
            .mockReturnValueOnce({ returning: returningMock });
        returningMock.mockResolvedValueOnce([{ version: VERSION_DB + 1 }]);

        // when
        const neueVersion = await update(ID, gastUpdate, `"${VERSION_DB}"`);

        // then
        expect(neueVersion).toBe(VERSION_DB + 1);
        expect(setMock).toHaveBeenCalledWith(
            expect.objectContaining({
                nachname: 'Nagel',
                geburtsdatum: '1990-01-02',
                homepage: null,
                version: VERSION_DB + 1,
            }),
        );
    });

    test('Gast nicht vorhanden', async () => {
        // given
        limitMock.mockResolvedValueOnce([]);

        // when / then
        await expect(update(ID, gastUpdate, '"0"')).rejects.toThrow(NotFoundError);
        expect(updateMock).not.toHaveBeenCalled();
    });

    test('ungueltige Versionsnummer', async () => {
        // when / then
        await expect(update(ID, gastUpdate, 'abc')).rejects.toThrow(VersionInvalidError);
        expect(selectMock).not.toHaveBeenCalled();
    });

    test('veraltete Versionsnummer', async () => {
        // given
        limitMock.mockResolvedValueOnce([{ version: VERSION_DB }]);

        // when / then
        await expect(update(ID, gastUpdate, '"1"')).rejects.toThrow(VersionOutdatedError);
        expect(updateMock).not.toHaveBeenCalled();
    });

    test('E-Mail-Adresse gehoert einem anderen Gast', async () => {
        // given
        limitMock
            .mockResolvedValueOnce([{ version: VERSION_DB }])
            .mockResolvedValueOnce([{ id: 1001 }]);

        // when / then
        await expect(update(ID, gastUpdate, `"${VERSION_DB}"`)).rejects.toThrow(EmailExistsError);
        expect(updateMock).not.toHaveBeenCalled();
    });

    test('gleichzeitige Aenderung zwischen Pruefung und UPDATE wird erkannt', async () => {
        // given: das UPDATE findet keine Zeile mehr mit der erwarteten Version
        limitMock.mockResolvedValueOnce([{ version: VERSION_DB }]).mockResolvedValueOnce([]);
        whereMock
            .mockReturnValueOnce({ limit: limitMock })
            .mockReturnValueOnce({ limit: limitMock })
            .mockReturnValueOnce({ returning: returningMock });
        returningMock.mockResolvedValueOnce([]);

        // when / then
        await expect(update(ID, gastUpdate, `"${VERSION_DB}"`)).rejects.toThrow(
            VersionOutdatedError,
        );
    });
});
