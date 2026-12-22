-- GendaCom multi-route migration repair
-- Run this against the `gendacom` database in phpMyAdmin.
-- Safe to run more than once: it creates missing objects and aligns the
-- new UUID columns to the collations used by the existing tables.

-- 1) Ensure the route marker column exists.
SET @has_route_marker := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'routes'
    AND COLUMN_NAME = 'is_system_generated'
);
SET @ddl := IF(
  @has_route_marker = 0,
  'ALTER TABLE routes ADD COLUMN is_system_generated TINYINT(1) NOT NULL DEFAULT 0 AFTER status',
  'SELECT 1'
);
PREPARE genda_stmt FROM @ddl;
EXECUTE genda_stmt;
DEALLOCATE PREPARE genda_stmt;

-- 2) Ensure the supporting index exists.
SET @has_route_index := (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'routes'
    AND INDEX_NAME = 'idx_routes_agency_generated_status'
);
SET @ddl := IF(
  @has_route_index = 0,
  'CREATE INDEX idx_routes_agency_generated_status ON routes (agency_id, is_system_generated, status)',
  'SELECT 1'
);
PREPARE genda_stmt FROM @ddl;
EXECUTE genda_stmt;
DEALLOCATE PREPARE genda_stmt;

-- 3) Create the agency route fare table if it is missing.
CREATE TABLE IF NOT EXISTS agency_route_segment_prices (
  id CHAR(36) NOT NULL,
  route_id CHAR(36) NOT NULL,
  from_route_stop_id CHAR(36) NOT NULL,
  to_route_stop_id CHAR(36) NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'RWF',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_agency_route_segment_fare (route_id, from_route_stop_id, to_route_stop_id),
  KEY idx_agency_route_segment_prices_route (route_id),
  KEY idx_agency_route_segment_prices_from (from_route_stop_id),
  KEY idx_agency_route_segment_prices_to (to_route_stop_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4) Create the trip-to-route snapshot table if it is missing.
CREATE TABLE IF NOT EXISTS trip_route_segments (
  id CHAR(36) NOT NULL,
  trip_id CHAR(36) NOT NULL,
  route_id CHAR(36) NOT NULL,
  segment_order SMALLINT UNSIGNED NOT NULL,
  route_name_snapshot VARCHAR(180) NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'RWF',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_trip_route_segments_order (trip_id, segment_order),
  KEY idx_trip_route_segments_trip (trip_id),
  KEY idx_trip_route_segments_route (route_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5) Read the actual character sets/collations from the existing tables.
SELECT CHARACTER_SET_NAME, COLLATION_NAME
  INTO @routes_charset, @routes_collation
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'routes'
  AND COLUMN_NAME = 'id'
LIMIT 1;

SELECT CHARACTER_SET_NAME, COLLATION_NAME
  INTO @route_stops_charset, @route_stops_collation
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'route_stops'
  AND COLUMN_NAME = 'id'
LIMIT 1;

SELECT CHARACTER_SET_NAME, COLLATION_NAME
  INTO @trips_charset, @trips_collation
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'trips'
  AND COLUMN_NAME = 'id'
LIMIT 1;

-- 6) Match each new foreign-key-like UUID column to the exact collation of
-- the existing ID column it is compared/joined against. This avoids assuming
-- utf8mb4_general_ci or utf8mb4_unicode_ci for the user's existing database.
SET @ddl := CONCAT(
  'ALTER TABLE agency_route_segment_prices ',
  'MODIFY COLUMN route_id CHAR(36) CHARACTER SET ', @routes_charset,
  ' COLLATE ', @routes_collation, ' NOT NULL, ',
  'MODIFY COLUMN from_route_stop_id CHAR(36) CHARACTER SET ', @route_stops_charset,
  ' COLLATE ', @route_stops_collation, ' NOT NULL, ',
  'MODIFY COLUMN to_route_stop_id CHAR(36) CHARACTER SET ', @route_stops_charset,
  ' COLLATE ', @route_stops_collation, ' NOT NULL'
);
PREPARE genda_stmt FROM @ddl;
EXECUTE genda_stmt;
DEALLOCATE PREPARE genda_stmt;

SET @ddl := CONCAT(
  'ALTER TABLE trip_route_segments ',
  'MODIFY COLUMN trip_id CHAR(36) CHARACTER SET ', @trips_charset,
  ' COLLATE ', @trips_collation, ' NOT NULL, ',
  'MODIFY COLUMN route_id CHAR(36) CHARACTER SET ', @routes_charset,
  ' COLLATE ', @routes_collation, ' NOT NULL'
);
PREPARE genda_stmt FROM @ddl;
EXECUTE genda_stmt;
DEALLOCATE PREPARE genda_stmt;

-- 7) Show the resulting table columns so the repair can be verified.
SHOW FULL COLUMNS FROM agency_route_segment_prices;
SHOW FULL COLUMNS FROM trip_route_segments;
