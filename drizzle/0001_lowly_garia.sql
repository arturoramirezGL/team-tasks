ALTER TABLE "tasks" ADD COLUMN "board_position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
WITH "ranked" AS (
	SELECT "id", ROW_NUMBER() OVER (PARTITION BY "column_id" ORDER BY "created_at") - 1 AS "pos"
	FROM "tasks"
)
UPDATE "tasks" SET "board_position" = "ranked"."pos" FROM "ranked" WHERE "tasks"."id" = "ranked"."id";