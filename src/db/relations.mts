import { defineRelations } from 'drizzle-orm';
import { adresseTable, buchungTable, gastTable } from './schema.mts';

export const relations = defineRelations(
    { adresseTable, buchungTable, gastTable },
    (rel) => ({
        gastTable: {
            adresseTable: rel.one.adresseTable(),
            buchungTable: rel.many.buchungTable(),
        },
        adresseTable: {
            gastTable: rel.one.gastTable({
                from: rel.adresseTable.gastId,
                to: rel.gastTable.id,
            }),
        },
        buchungTable: {
            gastTable: rel.one.gastTable({
                from: rel.buchungTable.gastId,
                to: rel.gastTable.id,
            }),
        },
    }),
);
