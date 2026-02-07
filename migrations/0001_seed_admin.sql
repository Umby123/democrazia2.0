INSERT INTO "users" (
  "id",
  "auth_provider",
  "auth_provider_id",
  "email",
  "first_name",
  "last_name",
  "profile_image_url",
  "role",
  "created_at",
  "updated_at"
)
VALUES (
  'github:86933673',
  'github',
  '86933673',
  NULL,
  'Umby123',
  NULL,
  NULL,
  'admin',
  now(),
  now()
)
ON CONFLICT ("id") DO UPDATE SET
  "auth_provider" = EXCLUDED."auth_provider",
  "auth_provider_id" = EXCLUDED."auth_provider_id",
  "role" = EXCLUDED."role",
  "updated_at" = EXCLUDED."updated_at";
