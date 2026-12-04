ALTER TABLE reminders ADD COLUMN notification_due_on DATE;

CREATE TABLE notification_destinations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    provider TEXT NOT NULL CHECK (provider IN ('discord', 'ntfy', 'gotify')),
    endpoint TEXT NOT NULL,
    topic TEXT NOT NULL DEFAULT '',
    token TEXT NOT NULL DEFAULT '',
    enabled BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE notification_deliveries (
    destination_id UUID NOT NULL REFERENCES notification_destinations(id) ON DELETE CASCADE,
    reminder_key TEXT NOT NULL,
    due_on DATE NOT NULL,
    tone TEXT NOT NULL,
    attempt_id UUID NOT NULL UNIQUE,
    next_attempt_at TIMESTAMPTZ NOT NULL,
    sent_at TIMESTAMPTZ,
    PRIMARY KEY (destination_id, reminder_key, due_on, tone)
);
