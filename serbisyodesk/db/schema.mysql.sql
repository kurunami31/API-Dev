-- ============================================================
--  SerbisyoDesk - Barangay Service Request API
--  MySQL 8.x version of the schema
-- ============================================================
--  The project runs on SQLite by default because it needs no
--  server installation. This file is the same design expressed
--  in MySQL, for schools or offices that already run MySQL.
--
--  Import with:
--    mysql -u root -p < db/schema.mysql.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS serbisyodesk
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE serbisyodesk;

-- ------------------------------------------------------------
-- Lookup: the kinds of service a resident can report
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(80)  NOT NULL,
  slug        VARCHAR(80)  NOT NULL,
  description VARCHAR(255) NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name),
  UNIQUE KEY uq_categories_slug (slug)
) ENGINE = InnoDB;

-- ------------------------------------------------------------
-- Lookup: barangay personnel a request can be assigned to
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS staff (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name  VARCHAR(120) NOT NULL,
  role       VARCHAR(80)  NOT NULL DEFAULT 'staff',
  is_active  TINYINT(1)   NOT NULL DEFAULT 1,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT chk_staff_active CHECK (is_active IN (0, 1))
) ENGINE = InnoDB;

-- ------------------------------------------------------------
-- Main resource: a service request filed by a resident
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS requests (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  reference_no      VARCHAR(20)  NOT NULL,
  category_id       INT UNSIGNED NOT NULL,
  assigned_staff_id INT UNSIGNED NULL,
  requester_name    VARCHAR(80)  NOT NULL,
  contact_number    VARCHAR(15)  NOT NULL,
  purok             VARCHAR(60)  NULL,
  description       VARCHAR(500) NOT NULL,
  priority          ENUM('low', 'normal', 'high') NOT NULL DEFAULT 'normal',
  status            ENUM('pending', 'in_progress', 'resolved', 'cancelled')
                    NOT NULL DEFAULT 'pending',
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
                    ON UPDATE CURRENT_TIMESTAMP,
  resolved_at       TIMESTAMP    NULL DEFAULT NULL,
  deleted_at        TIMESTAMP    NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_requests_reference (reference_no),
  KEY idx_requests_status (status),
  KEY idx_requests_category (category_id),
  KEY idx_requests_deleted (deleted_at),
  CONSTRAINT fk_requests_category
    FOREIGN KEY (category_id) REFERENCES categories (id),
  CONSTRAINT fk_requests_staff
    FOREIGN KEY (assigned_staff_id) REFERENCES staff (id)
) ENGINE = InnoDB;

-- ------------------------------------------------------------
-- Sample data (same rows as src/db/seed.sql)
-- ------------------------------------------------------------
INSERT IGNORE INTO categories (id, name, slug, description) VALUES
  (1, 'Road and Drainage',     'road-drainage',      'Potholes, clogged canals, damaged sidewalks'),
  (2, 'Waste Collection',      'waste-collection',   'Uncollected garbage and illegal dumping'),
  (3, 'Street Lighting',       'street-lighting',    'Broken or missing street lights'),
  (4, 'Water Supply',          'water-supply',       'Interrupted or contaminated water service'),
  (5, 'Peace and Order',       'peace-order',        'Noise complaints, disputes, curfew issues'),
  (6, 'Health and Sanitation', 'health-sanitation',  'Dengue hotspots, stray animals, sanitary concerns');

INSERT IGNORE INTO staff (id, full_name, role, is_active) VALUES
  (1, 'Rodolfo S. Ampo',   'Barangay Captain',      1),
  (2, 'Lorna P. Bautista', 'Barangay Secretary',    1),
  (3, 'Elmer T. Cabasa',   'Maintenance Crew Lead', 1),
  (4, 'Jocelyn M. Rivera', 'Barangay Health Worker', 1);
