CREATE TABLE "pd_mentions" (
	"target_pd_id" uuid NOT NULL,
	"user_id" varchar NOT NULL,
	"handle" varchar NOT NULL,
	CONSTRAINT "pd_mentions_target_pd_id_user_id_pk" PRIMARY KEY("target_pd_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "repd_mentions" (
	"target_repd_id" uuid NOT NULL,
	"user_id" varchar NOT NULL,
	"handle" varchar NOT NULL,
	CONSTRAINT "repd_mentions_target_repd_id_user_id_pk" PRIMARY KEY("target_repd_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "pd_mentions" ADD CONSTRAINT "pd_mentions_target_pd_id_pds_id_fk" FOREIGN KEY ("target_pd_id") REFERENCES "public"."pds"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repd_mentions" ADD CONSTRAINT "repd_mentions_target_repd_id_repds_id_fk" FOREIGN KEY ("target_repd_id") REFERENCES "public"."repds"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pd_mentions_user_id_idx" ON "pd_mentions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "repd_mentions_user_id_idx" ON "repd_mentions" USING btree ("user_id");