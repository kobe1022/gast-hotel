import { describe, expect, test } from 'vitest';
import { EmailExistsError } from './errors.mts';
import { withUniqueEmail } from './email-conflict.mts';

const email = 'anna.neumann@acme.com';

// so wie von "pg" geworfen und von Drizzle verpackt
const dbError = (constraint: string) =>
    new Error('Failed query', {
        cause: Object.assign(new Error('duplicate key'), { code: '23505', constraint }),
    });

describe('withUniqueEmail', () => {
    test('liefert das Ergebnis der Operation', async () => {
        await expect(withUniqueEmail(email, async () => await Promise.resolve(1))).resolves.toBe(1);
    });

    test('EmailExistsError bei verletztem UNIQUE fuer die E-Mail', async () => {
        // when
        const result = withUniqueEmail(email, async () => {
            await Promise.resolve();
            throw dbError('gast_email_key');
        });

        // then
        await expect(result).rejects.toThrow(EmailExistsError);
    });

    test('andere Fehler bleiben unveraendert', async () => {
        // given
        const error = dbError('adresse_gast_id_key');

        // when
        const result = withUniqueEmail(email, async () => {
            await Promise.resolve();
            throw error;
        });

        // then
        await expect(result).rejects.toBe(error);
    });
});
