package api

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/domitara/domitara/apps/api/internal/config"
	"github.com/domitara/domitara/apps/api/internal/service"
)

func TestNotificationDestinationsRequireAdmin(t *testing.T) {
	cfg := &config.Config{JWTSecret: "test-secret-for-notification-routes"}
	router := NewRouter(nil, cfg, nil)
	const path = "/api/v1/admin/notification-destinations"
	const destination = path + "/8e655554-50b1-494c-9b7d-f0f7e1581703"

	member, err := service.SignToken(service.Claims{Sub: 1, Role: "member", Exp: time.Now().Add(time.Hour).Unix()}, cfg.JWTSecret)
	if err != nil {
		t.Fatal(err)
	}
	for _, tt := range []struct {
		method string
		path   string
		body   string
	}{
		{method: http.MethodGet, path: path},
		{method: http.MethodPost, path: path, body: `{"name":"Home","enabled":true,"provider":"ntfy","endpoint":"https://ntfy.sh","topic":"reminders"}`},
		{method: http.MethodPut, path: destination, body: `{"name":"Home","enabled":false,"topic":"reminders"}`},
		{method: http.MethodDelete, path: destination},
		{method: http.MethodPost, path: destination + "/test"},
	} {
		req := httptest.NewRequest(tt.method, tt.path, strings.NewReader(tt.body))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Authorization", "Bearer "+member)
		resp := httptest.NewRecorder()
		router.ServeHTTP(resp, req)
		if resp.Code != http.StatusForbidden {
			t.Errorf("%s %s returned %d: %s", tt.method, tt.path, resp.Code, resp.Body.String())
		}
	}
}
