import { randomEmail, randomUsername } from '../constants.mts';

/**
 * Gültige Daten für einen neuen Gast mit eindeutiger E-Mail-Adresse.
 * @param prefix Beginn von E-Mail-Adresse und Benutzername
 */
export const neuerGast = (prefix: string) => {
    return {
        vorname: 'Integrationstest',
        nachname: 'Neumann',
        email: randomEmail(prefix),
        treuestufe: 1,
        hasNewsletter: false,
        geburtsdatum: '1990-01-31',
        username: randomUsername(prefix),
        adresse: { plz: '76133', ort: 'Karlsruhe' },
        buchungen: [
            {
                betrag: 199.9,
                waehrung: 'EUR',
                zimmerkategorie: 'DOPPELZIMMER',
                verpflegung: 'FRUEHSTUECK',
                zahlungsart: 'KREDITKARTE',
                anreise: '2027-03-01',
                abreise: '2027-03-04',
                anzahlGaeste: 2,
            },
        ],
    };
};
