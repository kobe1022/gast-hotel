ALTER TABLE "gast"."gast" ALTER COLUMN "has_newsletter" SET DEFAULT false;--> statement-breakpoint
CREATE INDEX "adresse_plz_idx" ON "gast"."adresse" ("plz");--> statement-breakpoint
CREATE INDEX "gast_nachname_idx" ON "gast"."gast" ("nachname");--> statement-breakpoint
ALTER TABLE "gast"."adresse" ADD CONSTRAINT "adresse_plz_check" CHECK ("plz" ~ '^[0-9]{5}$');--> statement-breakpoint
ALTER TABLE "gast"."buchung" ADD CONSTRAINT "buchung_waehrung_check" CHECK ("waehrung" ~ '^[A-Z]{3}$');--> statement-breakpoint
ALTER TABLE "gast"."buchung" ADD CONSTRAINT "buchung_abreise_check" CHECK ("abreise" > "anreise");--> statement-breakpoint
ALTER TABLE "gast"."buchung" ADD CONSTRAINT "buchung_anzahl_gaeste_check" CHECK ("anzahl_gaeste" BETWEEN 1 AND 10);--> statement-breakpoint
ALTER TABLE "gast"."gast" ADD CONSTRAINT "gast_treuestufe_check" CHECK ("treuestufe" BETWEEN 0 AND 9);--> statement-breakpoint
ALTER TABLE "gast"."gast" ADD CONSTRAINT "gast_geburtsdatum_check" CHECK ("geburtsdatum" < current_date);