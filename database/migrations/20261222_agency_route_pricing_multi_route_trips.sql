-- GendaCom: agency-owned route fares and trips composed from multiple routes.
-- Run this migration ONCE against the existing `gendacom` database before
-- starting the updated backend.

ALTER TABLE routes
  ADD COLUMN is_system_generated TINYINT(1) NOT NULL DEFAULT 0 AFTER status;

CREATE INDEX idx_routes_agency_generated_status
  ON routes (agency_id, is_system_generated, status);

-- Fare template for each pair of consecutive stops on an agency route.
-- We intentionally keep referential checks in the transaction-based API so
-- this migration does not assume an unknown charset/collation on older IDs.
CREATE TABLE agency_route_segment_prices (
  id CHAR(36) NOT NULL,
  route_id CHAR(36) NOT NULL,
  from_route_stop_id CHAR(36) NOT NULL,
  to_route_stop_id CHAR(36) NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'RWF',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_agency_route_segment_fare (
    route_id,
    from_route_stop_id,
    to_route_stop_id
  ),
  KEY idx_agency_route_segment_prices_route (route_id),
  KEY idx_agency_route_segment_prices_from (from_route_stop_id),
  KEY idx_agency_route_segment_prices_to (to_route_stop_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Records which agency route templates were selected to compose each trip.
-- `price` and `route_name_snapshot` are snapshots for historical reporting.
CREATE TABLE trip_route_segments (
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

-- Existing trips remain unchanged. Their original route_stops and
-- trip_segment_prices continue to be used by passenger search and bookings.
