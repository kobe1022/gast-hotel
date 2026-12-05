import { type Suchparameter } from '../service/suchparameter.mts';

// -----------------------------------------------------------------------------
// I D   f u e r   G r a p h Q L
// -----------------------------------------------------------------------------

// Ein "branded type" bleibt derselbe Typ im Typsystem, erhaelt aber eine
// zusaetzliche Property, die NUR im Typsystem verfuegbar ist
export type ID = string & { readonly __brand: 'ID' };

export const toID = (value: number): ID => value.toString() as ID;

// -----------------------------------------------------------------------------
// S u c h e
// -----------------------------------------------------------------------------
export type SuchParameterInput = {
    readonly [Key in keyof Suchparameter]?: Suchparameter[Key] | null;
};

/** Die Suche erwartet Strings wie bei den Query-Parametern von REST. */
export const toSuchparameter = (input?: SuchParameterInput | null): Record<string, string> =>
    Object.fromEntries(
        Object.entries(input ?? {})
            .filter(([, value]) => value !== null && value !== undefined)
            .map(([key, value]) => [key, String(value)]),
    );

// -----------------------------------------------------------------------------
// N e u a n l e g e n
// -----------------------------------------------------------------------------
export type GastNeuInput = Readonly<Record<string, unknown>> & {
    readonly homepage?: string | null;
};

export type CreatePayload = {
    readonly id: ID;
};

// -----------------------------------------------------------------------------
// A e n d e r n   u n d   L o e s c h e n
// -----------------------------------------------------------------------------
export type GastUpdateInput = Readonly<Record<string, unknown>> & {
    readonly id: string;
    readonly version: number;
    readonly homepage?: string | null;
};

export type UpdatePayload = {
    readonly version: number;
};

export type DeletePayload = {
    readonly success: boolean;
};
