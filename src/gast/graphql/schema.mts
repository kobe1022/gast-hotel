import { verpflegungEnum, zahlungsartEnum, zimmerkategorieEnum } from '../../db/schema.mts';

// die Werte der Enums stehen nur im DB-Schema
const werte = (values: readonly string[]) => values.join('\n        ');

// -----------------------------------------------------------------------------
// G r a p h Q L   S c h e m a
// -----------------------------------------------------------------------------
export const typeDefs = /* GraphQL */ `
    "Gastdaten lesen"
    type Query {
        gast(id: ID!): Gast!
        gaeste(input: SuchParameterInput): [Gast!]!
    }

    "Gäste neu anlegen, ändern und löschen, Tokens anfordern"
    type Mutation {
        create(input: GastNeuInput!): CreatePayload!
        update(input: GastUpdateInput!): UpdatePayload!
        delete(id: ID!): DeletePayload!
        token(username: String!, password: String!): TokenPayload!
    }

    "Datenschema zu einem Gast, der gelesen wird"
    type Gast {
        id: ID!
        version: Int!
        vorname: String!
        nachname: String!
        email: String!
        treuestufe: Int!
        hasNewsletter: Boolean!
        geburtsdatum: String
        homepage: String
        username: String!
        adresse: Adresse
        "nur bei der Suche mit ID"
        buchungen: [Buchung!]
    }

    "Adresse eines Gastes"
    type Adresse {
        plz: String!
        ort: String!
    }

    "Buchung eines Gastes"
    type Buchung {
        betrag: Float!
        waehrung: String!
        zimmerkategorie: Zimmerkategorie!
        verpflegung: Verpflegung!
        zahlungsart: Zahlungsart!
        anreise: String!
        abreise: String!
        anzahlGaeste: Int!
    }

    "Generierte ID bei erfolgreichem Neuanlegen"
    type CreatePayload {
        id: ID!
    }

    "Neue Versionsnummer nach erfolgreichem Aendern"
    type UpdatePayload {
        version: Int!
    }

    "Flag, ob das Loeschen durchgefuehrt wurde"
    type DeletePayload {
        success: Boolean!
    }

    "Access- und Refresh-Token einschliesslich Ablauf-Zeitstempel"
    type TokenPayload {
        access_token: String!
        expires_in: Int!
        refresh_token: String!
        refresh_expires_in: Int!
    }

    "Suchparameter für Gäste"
    input SuchParameterInput {
        vorname: String
        nachname: String
        email: String
        treuestufe: Int
        hasNewsletter: Boolean
        username: String
        homepage: String
        plz: String
        ort: String
    }

    "Daten für einen neuen Gast"
    input GastNeuInput {
        vorname: String!
        nachname: String!
        email: String!
        treuestufe: Int!
        hasNewsletter: Boolean!
        geburtsdatum: String!
        homepage: String
        username: String!
        adresse: AdresseInput!
        buchungen: [BuchungInput!]!
    }

    "Daten zum Aendern eines Gastes (ohne Adresse und Buchungen)"
    input GastUpdateInput {
        id: ID!
        version: Int!
        vorname: String!
        nachname: String!
        email: String!
        treuestufe: Int!
        hasNewsletter: Boolean!
        geburtsdatum: String!
        homepage: String
    }

    "Adresse eines neuen Gastes"
    input AdresseInput {
        plz: String!
        ort: String!
    }

    "Buchung eines neuen Gastes"
    input BuchungInput {
        betrag: Float!
        waehrung: String!
        zimmerkategorie: Zimmerkategorie!
        verpflegung: Verpflegung!
        zahlungsart: Zahlungsart!
        anreise: String!
        abreise: String!
        anzahlGaeste: Int!
    }

    enum Zimmerkategorie {
        ${werte(zimmerkategorieEnum.enumValues)}
    }

    enum Verpflegung {
        ${werte(verpflegungEnum.enumValues)}
    }

    enum Zahlungsart {
        ${werte(zahlungsartEnum.enumValues)}
    }
`;
