package notifications

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
)

func TestProviderRequests(t *testing.T) {
	tests := []struct {
		destination Destination
		url         string
		header      string
		headerValue string
		body        string
	}{
		{
			destination: Destination{Provider: "discord", Endpoint: "https://discord.com/api/webhooks/123/SECRET?thread_id=456"},
			url:         "https://discord.com/api/webhooks/123/SECRET?thread_id=456&wait=true",
			body:        `{"allowed_mentions":{"parse":[]},"content":"Reminder\nFilter due @everyone"}`,
		},
		{
			destination: Destination{Provider: "ntfy", Endpoint: "https://example.test/ntfy/", Topic: "house-upkeep", Token: "tk_secret"},
			url:         "https://example.test/ntfy/",
			header:      "Authorization",
			headerValue: "Bearer tk_secret",
			body:        `{"message":"Filter due @everyone","title":"Reminder","topic":"house-upkeep"}`,
		},
		{
			destination: Destination{Provider: "gotify", Endpoint: "http://gotify:80/alerts", Token: "A_secret"},
			url:         "http://gotify:80/alerts/message",
			header:      "X-Gotify-Key",
			headerValue: "A_secret",
			body:        `{"message":"Filter due @everyone","priority":5,"title":"Reminder"}`,
		},
	}
	for _, tt := range tests {
		t.Run(tt.destination.Provider, func(t *testing.T) {
			req, err := newRequest(t.Context(), tt.destination, "Reminder", "Filter due @everyone")
			if err != nil {
				t.Fatal(err)
			}
			defer req.Body.Close()
			if req.Method != http.MethodPost || req.URL.String() != tt.url || req.Header.Get("Content-Type") != "application/json" {
				t.Fatalf("unexpected request: %s %s %v", req.Method, req.URL, req.Header)
			}
			if tt.header != "" && req.Header.Get(tt.header) != tt.headerValue {
				t.Fatalf("unexpected %s header", tt.header)
			}
			body, err := io.ReadAll(req.Body)
			if err != nil {
				t.Fatal(err)
			}
			if !json.Valid(body) || string(body) != tt.body {
				t.Fatalf("unexpected body: %s", body)
			}
		})
	}
}

func TestSendRejectsRedirectWithoutExposingUpstreamBody(t *testing.T) {
	var requests atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		requests.Add(1)
		w.Header().Set("Location", "/other")
		w.WriteHeader(http.StatusTemporaryRedirect)
		_, _ = w.Write([]byte("upstream-secret"))
	}))
	defer server.Close()

	err := Send(t.Context(), Destination{Provider: "ntfy", Endpoint: server.URL, Topic: "alerts"}, "Test", "Message")
	if err == nil || !strings.Contains(err.Error(), "HTTP 307") || strings.Contains(err.Error(), "upstream-secret") {
		t.Fatalf("unexpected send error: %v", err)
	}
	if n := requests.Load(); n != 1 {
		t.Fatalf("expected one request, got %d", n)
	}
}
