package handler

import (
	"context"
	"errors"
	"net/http"
	"strings"

	"github.com/danielgtaylor/huma/v2"
	"github.com/jackc/pgx/v5"

	apimw "github.com/domitara/domitara/apps/api/internal/api/middleware"
	store "github.com/domitara/domitara/apps/api/internal/db/sqlc"
	"github.com/domitara/domitara/apps/api/internal/notifications"
)

// NotificationDestinationsOutput contains the list of destinations with credentials omitted.
type NotificationDestinationsOutput struct {
	Body []store.ListNotificationDestinationsRow
}

// NotificationDestinationID identifies a destination in the request path.
type NotificationDestinationID struct {
	ID string `path:"id" format:"uuid"`
}

// NotificationDestinationSettings contains the fields an admin can edit.
type NotificationDestinationSettings struct {
	Name     string  `json:"name" maxLength:"100"`
	Endpoint *string `json:"endpoint,omitempty"`
	Topic    string  `json:"topic,omitempty"`
	Token    *string `json:"token,omitempty"`
	Enabled  bool    `json:"enabled"`
}

// CreateNotificationDestinationInput specifies a provider and its initial settings.
type CreateNotificationDestinationInput struct {
	Body struct {
		NotificationDestinationSettings
		Provider string `json:"provider" enum:"discord,ntfy,gotify"`
	}
}

// UpdateNotificationDestinationInput updates the settings for an existing destination.
type UpdateNotificationDestinationInput struct {
	NotificationDestinationID
	Body NotificationDestinationSettings
}

// CreateNotificationDestinationOutput returns the new destination ID.
type CreateNotificationDestinationOutput struct {
	Body struct {
		ID string `json:"id"`
	}
}

func (s NotificationDestinationSettings) apply(d store.NotificationDestination) (store.NotificationDestination, error) {
	d.Name = strings.TrimSpace(s.Name)
	if d.Name == "" {
		return d, huma.Error400BadRequest("enter a destination name")
	}
	if s.Endpoint != nil {
		d.Endpoint = strings.TrimSpace(*s.Endpoint)
	}
	if s.Token != nil {
		d.Token = strings.TrimSpace(*s.Token)
	}
	d.Topic = strings.TrimSpace(s.Topic)
	d.Enabled = s.Enabled
	switch d.Provider {
	case "discord":
		d.Topic, d.Token = "", ""
	case "gotify":
		d.Topic = ""
	}
	if len(d.Endpoint) > 2048 || len(d.Token) > 1024 {
		return d, huma.Error400BadRequest("the URL or token is too long")
	}
	if err := notificationConfig(d).Validate(); err != nil {
		return d, huma.Error400BadRequest(err.Error())
	}
	return d, nil
}

func notificationConfig(d store.NotificationDestination) notifications.Destination {
	return notifications.Destination{Provider: d.Provider, Endpoint: d.Endpoint, Topic: d.Topic, Token: d.Token}
}

// AdminListNotificationDestinations lists the instance's destinations.
func (h *Handler) AdminListNotificationDestinations(ctx context.Context, _ *struct{}) (*NotificationDestinationsOutput, error) {
	if _, err := apimw.RequireAdmin(ctx); err != nil {
		return nil, err
	}
	rows, err := h.q.ListNotificationDestinations(ctx)
	if err != nil {
		return nil, huma.Error500InternalServerError("failed to list notification destinations")
	}
	if rows == nil {
		rows = []store.ListNotificationDestinationsRow{}
	}
	return &NotificationDestinationsOutput{Body: rows}, nil
}

// AdminCreateNotificationDestination validates and saves a destination.
func (h *Handler) AdminCreateNotificationDestination(ctx context.Context, input *CreateNotificationDestinationInput) (*CreateNotificationDestinationOutput, error) {
	if _, err := apimw.RequireAdmin(ctx); err != nil {
		return nil, err
	}
	d, err := input.Body.apply(store.NotificationDestination{Provider: input.Body.Provider})
	if err != nil {
		return nil, err
	}
	id, err := h.q.CreateNotificationDestination(ctx, store.CreateNotificationDestinationParams{
		Name: d.Name, Provider: d.Provider, Endpoint: d.Endpoint, Topic: d.Topic, Token: d.Token, Enabled: d.Enabled,
	})
	if err != nil {
		return nil, huma.Error500InternalServerError("failed to add notification destination")
	}
	out := &CreateNotificationDestinationOutput{}
	out.Body.ID = id
	return out, nil
}

// AdminUpdateNotificationDestination saves edits and preserves omitted credentials.
func (h *Handler) AdminUpdateNotificationDestination(ctx context.Context, input *UpdateNotificationDestinationInput) (*struct{}, error) {
	if _, err := apimw.RequireAdmin(ctx); err != nil {
		return nil, err
	}
	current, err := h.getNotificationDestination(ctx, input.ID)
	if err != nil {
		return nil, err
	}
	d, err := input.Body.apply(current)
	if err != nil {
		return nil, err
	}
	params := store.UpdateNotificationDestinationParams{ID: d.ID, Name: d.Name, Topic: d.Topic, Enabled: d.Enabled}
	if input.Body.Endpoint != nil {
		params.Endpoint = &d.Endpoint
	}
	if input.Body.Token != nil {
		params.Token = &d.Token
	}
	n, err := h.q.UpdateNotificationDestination(ctx, params)
	if err != nil {
		return nil, huma.Error500InternalServerError("failed to update notification destination")
	}
	if n == 0 {
		return nil, huma.Error404NotFound("notification destination not found")
	}
	return nil, nil
}

// AdminDeleteNotificationDestination removes a destination and its delivery records.
func (h *Handler) AdminDeleteNotificationDestination(ctx context.Context, input *NotificationDestinationID) (*struct{}, error) {
	if _, err := apimw.RequireAdmin(ctx); err != nil {
		return nil, err
	}
	n, err := h.q.DeleteNotificationDestination(ctx, input.ID)
	if err != nil {
		return nil, huma.Error500InternalServerError("failed to remove notification destination")
	}
	if n == 0 {
		return nil, huma.Error404NotFound("notification destination not found")
	}
	return nil, nil
}

// AdminTestNotificationDestination sends a test message to a saved destination.
func (h *Handler) AdminTestNotificationDestination(ctx context.Context, input *NotificationDestinationID) (*struct{}, error) {
	if _, err := apimw.RequireAdmin(ctx); err != nil {
		return nil, err
	}
	d, err := h.getNotificationDestination(ctx, input.ID)
	if err != nil {
		return nil, err
	}
	if err := notifications.Send(ctx, notificationConfig(d), "Domitara test notification", "Your notification destination is working."); err != nil {
		return nil, huma.NewError(http.StatusBadGateway, err.Error())
	}
	return nil, nil
}

func (h *Handler) getNotificationDestination(ctx context.Context, id string) (store.NotificationDestination, error) {
	d, err := h.q.GetNotificationDestination(ctx, id)
	if errors.Is(err, pgx.ErrNoRows) {
		return d, huma.Error404NotFound("notification destination not found")
	}
	if err != nil {
		return d, huma.Error500InternalServerError("failed to load notification destination")
	}
	return d, nil
}
