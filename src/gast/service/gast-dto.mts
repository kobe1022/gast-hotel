import { AdresseDTO, type AdresseSelect } from './adresse-dto.mts';
import { BuchungDTO, type BuchungSelect } from './buchung-dto.mts';
import { gastTable } from '../../db/schema.mts';

export type GastSelect = typeof gastTable.$inferSelect;

export class GastDTO {
    id: number;
    version: number;
    vorname: string;
    nachname: string;
    email: string;
    treuestufe: number;
    hasNewsletter: boolean;
    geburtsdatum: string | null;
    homepage: string | null;
    username: string;
    adresse?: AdresseDTO;
    buchungen?: BuchungDTO[];

    constructor(
        drizzleGast: GastSelect,
        drizzleAdresse?: AdresseSelect | null,
        drizzleBuchungen?: BuchungSelect[],
    ) {
        const {
            id,
            version,
            vorname,
            nachname,
            email,
            treuestufe,
            hasNewsletter,
            geburtsdatum,
            homepage,
            username,
        } = drizzleGast;
        this.id = id;
        this.version = version;
        this.vorname = vorname;
        this.nachname = nachname;
        this.email = email;
        this.treuestufe = treuestufe;
        this.hasNewsletter = hasNewsletter;
        this.geburtsdatum = geburtsdatum;
        this.homepage = homepage;
        this.username = username;
        if (drizzleAdresse !== undefined && drizzleAdresse !== null) {
            this.adresse = new AdresseDTO(drizzleAdresse);
        }
        if (drizzleBuchungen !== undefined) {
            this.buchungen = drizzleBuchungen.map((buchung) => new BuchungDTO(buchung));
        }
    }
}
