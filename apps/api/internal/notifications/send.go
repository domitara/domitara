// Package notifications sends reminders to external notification services.
package notifications

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"
)

// Destination contains the connection settings for a notification provider.
type Destination struct {
	Provider string
	Endpoint string
	Topic    string
	Token    string
}

var discordPath = regexp.MustCompile(`^/api/(v[0-9]+/)?webhooks/[0-9]+/[A-Za-z0-9_-]+$`)
var ntfyTopic = regexp.MustCompile(`^[-_A-Za-z0-9]{1,64}$`)
var accessToken = regexp.MustCompile(`^[!-~]*$`)

// Validate checks the endpoint and provider-specific settings.
func (d Destination) Validate() error {
	_, err := d.publishURL()
	return err
}

func (d Destination) publishURL() (*url.URL, error) {
	u, err := url.Parse(d.Endpoint)
	if err != nil || u.Hostname() == "" || u.User != nil ||
		(u.Scheme != "http" && u.Scheme != "https") || strings.Contains(d.Endpoint, "#") {
		return nil, errors.New("enter a valid HTTP or HTTPS URL")
	}
	switch d.Provider {
	case "discord":
		if u.Scheme != "https" || (u.Port() != "" && u.Port() != "443") ||
			(!strings.EqualFold(u.Hostname(), "discord.com") && !strings.EqualFold(u.Hostname(), "discordapp.com")) ||
			!discordPath.MatchString(u.EscapedPath()) {
			return nil, errors.New("enter a Discord webhook URL")
		}
		query := u.Query()
		query.Set("wait", "true")
		u.RawQuery = query.Encode()
	case "ntfy", "gotify":
		if u.RawQuery != "" || u.ForceQuery {
			return nil, errors.New("enter the server URL without query parameters")
		}
		if !accessToken.MatchString(d.Token) {
			return nil, errors.New("enter a token without spaces")
		}
		if d.Provider == "ntfy" {
			if !ntfyTopic.MatchString(d.Topic) {
				return nil, errors.New("enter an ntfy topic using 1–64 letters, numbers, hyphens, or underscores")
			}
		} else {
			if d.Token == "" {
				return nil, errors.New("enter a Gotify application token")
			}
			u = u.JoinPath("message")
		}
	default:
		return nil, errors.New("select a supported notification service")
	}
	return u, nil
}

var client = &http.Client{
	Timeout: 8 * time.Second,
	CheckRedirect: func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	},
}

// Send publishes one notification to the destination.
func Send(ctx context.Context, d Destination, title, message string) error {
	req, err := newRequest(ctx, d, title, message)
	if err != nil {
		return err
	}
	resp, err := client.Do(req)
	if err != nil {
		// Transport errors include the URL, which may be a secret webhook.
		return errors.New("could not reach the notification service")
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("notification service returned HTTP %d", resp.StatusCode)
	}
	return nil
}

func newRequest(ctx context.Context, d Destination, title, message string) (*http.Request, error) {
	u, err := d.publishURL()
	if err != nil {
		return nil, err
	}

	payload := map[string]any{"title": title, "message": message}
	switch d.Provider {
	case "discord":
		payload = map[string]any{
			"content":          trimDiscordContent(title + "\n" + message),
			"allowed_mentions": map[string]any{"parse": []string{}},
		}
	case "ntfy":
		payload["topic"] = d.Topic
	case "gotify":
		payload["priority"] = 5
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return nil, errors.New("could not encode notification")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, u.String(), bytes.NewReader(body))
	if err != nil {
		return nil, errors.New("could not build notification request")
	}
	req.Header.Set("Content-Type", "application/json")
	switch d.Provider {
	case "ntfy":
		if d.Token != "" {
			req.Header.Set("Authorization", "Bearer "+d.Token)
		}
	case "gotify":
		req.Header.Set("X-Gotify-Key", d.Token)
	}

	return req, nil
}

func trimDiscordContent(s string) string {
	units := 0
	for i, r := range s {
		units++
		if r > 0xffff {
			units++
		}
		if units > 2000 {
			return s[:i]
		}
	}
	return s
}
