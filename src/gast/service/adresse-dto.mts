import { adresseTable } from '../../db/schema.mts';

export type AdresseSelect = typeof adresseTable.$inferSelect;

export class AdresseDTO {
    id: number;
    plz: string;
    ort: string;

    constructor(drizzleObj: AdresseSelect) {
        const { id, plz, ort } = drizzleObj;
        this.id = id;
        this.plz = plz;
        this.ort = ort;
    }
}
