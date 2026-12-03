import { defineRelations } from 'drizzle-orm';
import * as schema from './schema';

export const relations = defineRelations(schema, (r) => ({
    adresseInGast: {
        gastInGast: r.one.gastInGast({
            from: r.adresseInGast.gastId,
            to: r.gastInGast.id,
        }),
    },
    gastInGast: {
        adresseInGasts: r.one.adresseInGast(),
        buchungInGasts: r.many.buchungInGast(),
    },
    buchungInGast: {
        gastInGast: r.one.gastInGast({
            from: r.buchungInGast.gastId,
            to: r.gastInGast.id,
        }),
    },
}));
