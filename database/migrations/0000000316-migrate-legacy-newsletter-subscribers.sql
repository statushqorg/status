-- Existing subscribers predate the framework's per-list subscriptions.
-- Preserve their delivery state and legacy unsubscribe token on the original
-- row. Give each default-list membership an independent unsubscribe token.
ALTER TABLE "subscribers" ADD COLUMN "unsubscribed_at" TEXT;

INSERT INTO "email_lists" ("name", "slug", "double_opt_in")
VALUES ('Default', 'default', 0)
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "email_list_subscribers" (
  "email_list_id", "subscriber_id", "status", "source", "subscribed_at", "uuid"
)
SELECT
  list."id",
  subscriber."id",
  coalesce(subscriber."status", 'pending'),
  subscriber."source",
  CASE WHEN subscriber."status" = 'subscribed' THEN subscriber."created_at" END,
  lower(hex(randomblob(16)))
FROM "subscribers" AS subscriber
JOIN "email_lists" AS list ON list."slug" = 'default'
WHERE subscriber."email" IS NOT NULL AND trim(subscriber."email") <> ''
  AND NOT EXISTS (
    SELECT 1
    FROM "email_list_subscribers" AS membership
    WHERE membership."email_list_id" = list."id"
      AND membership."subscriber_id" = subscriber."id"
  );
