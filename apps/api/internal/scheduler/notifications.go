package scheduler

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"

	"github.com/domitara/domitara/apps/api/internal/notifications"
)

func (s *Scheduler) runExternalNotifications(ctx context.Context) error {
	deliveries, err := s.q.ClaimNotificationDeliveries(ctx)
	if err != nil {
		return fmt.Errorf("claim notifications: %w", err)
	}

	var errs syncErrors
	for _, delivery := range deliveries {
		d, err := s.q.GetNotificationDestination(ctx, delivery.DestinationID)
		if errors.Is(err, pgx.ErrNoRows) {
			continue
		}
		if err != nil {
			errs.add(fmt.Errorf("load notification destination: %w", err))
			continue
		}
		if !d.Enabled {
			continue
		}
		err = notifications.Send(ctx, notifications.Destination{
			Provider: d.Provider, Endpoint: d.Endpoint, Topic: d.Topic, Token: d.Token,
		}, delivery.Title, delivery.Body)
		if err != nil {
			errs.add(fmt.Errorf("%s destination %s: %w", d.Provider, d.ID, err))
			errs.add(s.q.RetryNotificationDelivery(ctx, delivery.AttemptID))
			continue
		}
		errs.add(s.q.MarkNotificationSent(ctx, delivery.AttemptID))
	}
	return errs.err()
}
