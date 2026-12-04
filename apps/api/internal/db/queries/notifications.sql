-- name: ListNotificationDestinations :many
SELECT id, name, provider,
       (CASE WHEN provider = 'discord' THEN '' ELSE endpoint END)::text AS endpoint,
       topic, (token <> '')::boolean AS has_token, enabled
FROM notification_destinations
ORDER BY name, id;

-- name: GetNotificationDestination :one
SELECT * FROM notification_destinations WHERE id = $1;

-- name: CreateNotificationDestination :one
INSERT INTO notification_destinations (name, provider, endpoint, topic, token, enabled)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id;

-- name: UpdateNotificationDestination :execrows
UPDATE notification_destinations
SET name = sqlc.arg(name), endpoint = COALESCE(sqlc.narg(endpoint), endpoint),
    topic = sqlc.arg(topic), token = COALESCE(sqlc.narg(token), token),
    enabled = sqlc.arg(enabled)
WHERE id = sqlc.arg(id);

-- name: DeleteNotificationDestination :execrows
DELETE FROM notification_destinations WHERE id = $1;

-- name: ClaimNotificationDeliveries :many
WITH current_reminders AS (
    SELECT DISTINCT ON (r.key, r.notification_due_on)
           r.key, r.notification_due_on AS due_on, r.tone, r.title, r.body
    FROM reminders r
    JOIN (
        SELECT 'schedule_due_' || id::text AS key, next_due_at AS due_on, home_id
        FROM maintenance_schedules
        UNION ALL
        SELECT 'warranty_expiring_' || id::text, warranty_expires_at, home_id
        FROM items WHERE warranty_expires_at IS NOT NULL
    ) source ON source.key = r.key AND source.due_on = r.notification_due_on
    JOIN home_members hm ON hm.home_id = source.home_id AND hm.user_id = r.user_id
    WHERE EXISTS (SELECT 1 FROM notification_destinations WHERE enabled)
    ORDER BY r.key, r.notification_due_on, r.updated_at DESC
), candidates AS (
    SELECT d.id AS destination_id, r.key AS reminder_key, r.due_on, r.tone
    FROM notification_destinations d
    CROSS JOIN current_reminders r
    LEFT JOIN notification_deliveries existing
        ON existing.destination_id = d.id AND existing.reminder_key = r.key
        AND existing.due_on = r.due_on AND existing.tone = r.tone
    WHERE d.enabled AND existing.sent_at IS NULL
      AND (existing.next_attempt_at IS NULL OR existing.next_attempt_at <= now())
    ORDER BY COALESCE(existing.next_attempt_at, now()), d.id, r.key, r.due_on, r.tone
    LIMIT 25
), claimed AS (
    INSERT INTO notification_deliveries AS delivery
        (destination_id, reminder_key, due_on, tone, attempt_id, next_attempt_at)
    SELECT destination_id, reminder_key, due_on, tone, gen_random_uuid(), now() + interval '15 minutes'
    FROM candidates
    ORDER BY destination_id, reminder_key, due_on, tone
    ON CONFLICT (destination_id, reminder_key, due_on, tone) DO UPDATE
    SET attempt_id = EXCLUDED.attempt_id, next_attempt_at = EXCLUDED.next_attempt_at
    WHERE delivery.sent_at IS NULL AND delivery.next_attempt_at <= now()
    RETURNING destination_id, reminder_key, due_on, tone, attempt_id
)
SELECT c.attempt_id, c.destination_id, r.title, r.body
FROM claimed c
JOIN current_reminders r ON r.key = c.reminder_key AND r.due_on = c.due_on AND r.tone = c.tone;

-- name: MarkNotificationSent :exec
UPDATE notification_deliveries SET sent_at = now() WHERE attempt_id = $1;

-- name: RetryNotificationDelivery :exec
UPDATE notification_deliveries SET next_attempt_at = now() + interval '5 minutes' WHERE attempt_id = $1;
