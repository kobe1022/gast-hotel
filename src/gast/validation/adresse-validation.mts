import { z } from 'zod';

const MAX_LAENGE = 100;

export const AdresseSchema = z.strictObject({
    plz: z.string().regex(/^\d{5}$/u, { message: 'Die PLZ muss aus 5 Ziffern bestehen' }),
    ort: z.string().min(1, { message: 'Der Ort fehlt' }).max(MAX_LAENGE),
});

export type AdresseType = z.infer<typeof AdresseSchema>;
