import { describe, expect, it, vi } from 'vitest';

const limitMock = vi.fn();
const whereMock = vi.fn(() => ({ limit: limitMock }));
const leftJoinMock = vi.fn(() => ({ where: whereMock }));
const fromMock = vi.fn(() => ({ leftJoin: leftJoinMock }));
const selectMock = vi.fn(() => ({ from: fromMock }));

vi.mock('../../config/db.mts', () => ({ db: { select: selectMock } }));

const { findById } = await import('./gast-service.mts');

describe('gast-service: findById', () => {
    it('liefert den Gast inkl. Adresse bei vorhandener ID', async () => {
        limitMock.mockResolvedValueOnce([
            {
                gast: { id: 1000, nachname: 'Nagel' },
                adresse: { plz: '76133', ort: 'Karlsruhe' },
            },
        ]);

        const gast = await findById(1000);

        expect(gast).toEqual({
            id: 1000,
            nachname: 'Nagel',
            adresse: { plz: '76133', ort: 'Karlsruhe' },
        });
    });

    it('wirft NotFoundError bei nicht vorhandener ID', async () => {
        limitMock.mockResolvedValueOnce([]);

        await expect(findById(999_999)).rejects.toThrow('Kein Gast mit ID 999999');
    });
});
