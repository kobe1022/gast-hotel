import { EmailExistsError } from './errors.mts';

// https://www.postgresql.org/docs/current/errcodes-appendix.html
const UNIQUE_VIOLATION = '23505';
const EMAIL_CONSTRAINT = 'gast_email_key';

// Drizzle verpackt den Fehler des Treibers in "cause"
const isEmailConflict = (error: unknown): boolean => {
    if (!(error instanceof Error)) {
        return false;
    }
    const { code, constraint } = error as Error & { code?: string; constraint?: string };
    return (
        (code === UNIQUE_VIOLATION && constraint === EMAIL_CONSTRAINT) ||
        isEmailConflict(error.cause)
    );
};

/**
 * Eine Schreiboperation ausführen. Die vorherige Prüfung der E-Mail-Adresse kann
 * einen gleichzeitigen Request nicht erkennen, dann greift UNIQUE in der DB.
 * @param email Die E-Mail-Adresse, die geschrieben wird
 * @param operation Die Schreiboperation
 * @throws EmailExistsError falls UNIQUE für die E-Mail-Adresse verletzt ist
 */
export const withUniqueEmail = async <T,>(
    email: string,
    operation: () => Promise<T>,
): Promise<T> => {
    try {
        return await operation();
    } catch (err) {
        if (isEmailConflict(err)) {
            throw new EmailExistsError(email);
        }
        throw err;
    }
};
