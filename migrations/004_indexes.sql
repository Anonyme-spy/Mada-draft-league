-- Performance indexes for hot Phase 2 & Phase 3 queries
CREATE INDEX IF NOT EXISTS idx_predictions_match_key
  ON predictions (match_key);

CREATE INDEX IF NOT EXISTS idx_coach_links_status
  ON coach_links (status);

CREATE INDEX IF NOT EXISTS idx_transaction_proposals_status_created
  ON transaction_proposals (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_transaction_proposals_coach_id
  ON transaction_proposals (coach_id);

CREATE INDEX IF NOT EXISTS idx_league_announcements_created_at
  ON league_announcements (created_at DESC, id DESC);
