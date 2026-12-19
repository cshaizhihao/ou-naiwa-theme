-- The two historical windows close at the same cutover. Once seeded, do not
-- recalculate an existing baseline when upgrading the worker.
CREATE TABLE IF NOT EXISTS baseline (
  host TEXT PRIMARY KEY,
  from_utc TEXT NOT NULL,
  until_utc TEXT NOT NULL,
  visits INTEGER NOT NULL CHECK (visits >= 0)
);

-- One anonymous key per document makes network retries idempotent.
CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY,
  event_key TEXT NOT NULL UNIQUE,
  host TEXT NOT NULL REFERENCES baseline(host),
  visited_at INTEGER NOT NULL DEFAULT (unixepoch())
);
