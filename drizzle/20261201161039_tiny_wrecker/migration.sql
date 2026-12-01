CREATE SCHEMA "gast";
--> statement-breakpoint
CREATE TYPE "gast"."verpflegung" AS ENUM('UEBERNACHTUNG', 'FRUEHSTUECK', 'HALBPENSION', 'VOLLPENSION', 'ALL_INCLUSIVE');--> statement-breakpoint
CREATE TYPE "gast"."zahlungsart" AS ENUM('KREDITKARTE', 'BAR', 'UEBERWEISUNG', 'PAYPAL');--> statement-breakpoint
CREATE TYPE "gast"."zimmerkategorie" AS ENUM('EINZELZIMMER', 'DOPPELZIMMER', 'FAMILIENZIMMER', 'JUNIOR_SUITE', 'SUITE', 'PRESIDENTIAL_SUITE');--> statement-breakpoint
CREATE TABLE "gast"."adresse" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "gast"."adresse_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1000 CACHE 1),
	"plz" text NOT NULL,
	"ort" text NOT NULL,
	"gast_id" integer NOT NULL CONSTRAINT "adresse_gast_id_key" UNIQUE
);
--> statement-breakpoint
CREATE TABLE "gast"."buchung" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "gast"."buchung_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1000 CACHE 1),
	"betrag" numeric(10,2) NOT NULL,
	"waehrung" text NOT NULL,
	"zimmerkategorie" "gast"."zimmerkategorie" NOT NULL,
	"verpflegung" "gast"."verpflegung" NOT NULL,
	"zahlungsart" "gast"."zahlungsart" NOT NULL,
	"anreise" date NOT NULL,
	"abreise" date NOT NULL,
	"anzahl_gaeste" integer NOT NULL,
	"gast_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gast"."gast" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "gast"."gast_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1000 CACHE 1),
	"version" integer DEFAULT 0 NOT NULL,
	"vorname" text NOT NULL,
	"nachname" text NOT NULL,
	"email" text NOT NULL CONSTRAINT "gast_email_key" UNIQUE,
	"treuestufe" integer NOT NULL,
	"has_newsletter" boolean NOT NULL,
	"geburtsdatum" date,
	"homepage" text,
	"username" text NOT NULL,
	"erzeugt" timestamp DEFAULT now() NOT NULL,
	"aktualisiert" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "buchung_gast_id_idx" ON "gast"."buchung" ("gast_id");--> statement-breakpoint
ALTER TABLE "gast"."adresse" ADD CONSTRAINT "adresse_gast_id_fkey" FOREIGN KEY ("gast_id") REFERENCES "gast"."gast"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "gast"."buchung" ADD CONSTRAINT "buchung_gast_id_fkey" FOREIGN KEY ("gast_id") REFERENCES "gast"."gast"("id") ON DELETE CASCADE;