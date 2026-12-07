-- ============================================================
--  SerbisyoDesk - Barangay Service Request API
--  Database schema (SQLite)
-- ============================================================
--  The same design runs on MySQL: see db/schema.mysql.sql
-- ============================================================

PRAGMA foreign_keys = ON;

-- ------------------------------------------------------------
-- Lookup: the kinds of service a resident can report
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL UNIQUE,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- ------------------------------------------------------------
-- Lookup: barangay personnel a request can be assigned to
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS staff (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name  TEXT    NOT NULL,
  role       TEXT    NOT NULL DEFAULT 'staff',
  is_active  INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- ------------------------------------------------------------
-- Main resource: a service request filed by a resident
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS requests (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_no      TEXT    NOT NULL UNIQUE,
  category_id       INTEGER NOT NULL,
  assigned_staff_id INTEGER,
  requester_name    TEXT    NOT NULL,
  contact_number    TEXT    NOT NULL,
  purok             TEXT,
  description       TEXT    NOT NULL,
  priority          TEXT    NOT NULL DEFAULT 'normal'
                            CHECK (priority IN ('low', 'normal', 'high')),
  status            TEXT    NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending', 'in_progress', 'resolved', 'cancelled')),
  created_at        TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at        TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  resolved_at       TEXT,
  deleted_at        TEXT,

  FOREIGN KEY (category_id)       REFERENCES categories (id),
  FOREIGN KEY (assigned_staff_id) REFERENCES staff (id)
);

CREATE INDEX IF NOT EXISTS idx_requests_status   ON requests (status);
CREATE INDEX IF NOT EXISTS idx_requests_category ON requests (category_id);
CREATE INDEX IF NOT EXISTS idx_requests_deleted  ON requests (deleted_at);
