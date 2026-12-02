import { buchungTable } from '../../db/schema.mts';

export type BuchungSelect = typeof buchungTable.$inferSelect;

export class BuchungDTO {
    id: number;
    betrag: number;
    waehrung: string;
    zimmerkategorie: string;
    verpflegung: string;
    zahlungsart: string;
    anreise: string;
    abreise: string;
    anzahlGaeste: number;

    constructor(drizzleObj: BuchungSelect) {
        const {
            id,
            betrag,
            waehrung,
            zimmerkategorie,
            verpflegung,
            zahlungsart,
            anreise,
            abreise,
            anzahlGaeste,
        } = drizzleObj;
        this.id = id;
        this.betrag = Number.parseFloat(betrag);
        this.waehrung = waehrung;
        this.zimmerkategorie = zimmerkategorie;
        this.verpflegung = verpflegung;
        this.zahlungsart = zahlungsart;
        this.anreise = anreise;
        this.abreise = abreise;
        this.anzahlGaeste = anzahlGaeste;
    }
}
