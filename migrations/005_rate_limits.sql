-- Additive, idempotent table for fixed-window rate limiting.
CREATE TABLE IF NOT EXISTS rate_limit_windows (
  scope TEXT NOT NULL,
  window_key TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (scope, window_key, window_start)
);

CREATE INDEX IF NOT EXISTS rate_limit_windows_expires_at_idx
  ON rate_limit_windows (expires_at);
