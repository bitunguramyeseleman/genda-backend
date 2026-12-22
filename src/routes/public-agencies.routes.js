
import { Router } from 'express'
import pool from '../config/database.js'

const router = Router()

// ========================================
// GET ALL APPROVED AGENCIES
// GET /api/public/agencies
// ========================================

router.get('/', async (req, res, next) => {
  try {
    const [agencies] = await pool.execute(
      `
        SELECT
          id,
          name,
          status

        FROM agencies

        WHERE status = 'approved'

        ORDER BY name ASC
      `
    )

    return res.status(200).json({
      success: true,
      data: {
        agencies,
        total: agencies.length,
      },
    })
  } catch (error) {
    console.error('Public agencies error:', error)
    next(error)
  }
})

// ========================================
// GET ALL ACTIVE ROUTES OF AN AGENCY
// GET /api/public/agencies/:agencyId/routes
// ========================================

router.get('/:agencyId/routes', async (req, res, next) => {
  try {
    const { agencyId } = req.params

    // 1. Only verified agencies can be displayed.

    const [agencyRows] = await pool.execute(
      `
        SELECT
          id,
          name,
          status

        FROM agencies

        WHERE
          id = ?
          AND status = 'approved'

        LIMIT 1
      `,
      [agencyId]
    )

    if (agencyRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Iki kigo ntabwo kiboneka cyangwa nticyemewe.',
      })
    }

    const agency = agencyRows[0]

    // 2. Get the trip paths published by this agency. These internal routes
    // are built from the reusable routes selected when each trip is created.

    const [routeRows] = await pool.execute(
      `
        SELECT
          r.id AS route_id,
          r.name AS route_name,
          r.origin_station_id,
          r.destination_station_id,
          r.estimated_duration_minutes,
          r.status

        FROM routes r

        WHERE
          r.agency_id = ?
          AND r.status = 'active'
          AND EXISTS (
            SELECT 1
            FROM trips upcoming_trip
            WHERE upcoming_trip.route_id = r.id
              AND upcoming_trip.agency_id = r.agency_id
              AND upcoming_trip.departure_at >= NOW()
              AND upcoming_trip.status IN ('scheduled', 'boarding')
          )

        ORDER BY r.name ASC
      `,
      [agencyId]
    )

    const routes = []

    // 3. Get stops and trips for each route.

    for (const route of routeRows) {
      const [stops] = await pool.execute(
        `
          SELECT
            rs.id AS route_stop_id,
            rs.station_id,
            rs.stop_order,
            rs.arrival_offset_minutes,
            rs.departure_offset_minutes,

            s.name AS station_name,
            s.city,
            s.district,
            s.address

          FROM route_stops rs

          INNER JOIN stations s
            ON s.id = rs.station_id

          WHERE rs.route_id = ?

          ORDER BY rs.stop_order ASC
        `,
        [route.route_id]
      )

      // 4. Get upcoming trips and their buses.

      const [tripRows] = await pool.execute(
        `
          SELECT
            t.id AS trip_id,
            t.departure_at,
            t.arrival_at,
            t.base_price,
            t.currency,
            t.status AS trip_status,

            bus.id AS bus_id,
            bus.bus_name,
            bus.plate_number,
            bus.bus_type

          FROM trips t

          INNER JOIN buses bus
            ON bus.id = t.bus_id

          WHERE
            t.agency_id = ?
            AND t.route_id = ?
            AND t.departure_at >= NOW()
            AND t.status IN ('scheduled', 'boarding')
            AND bus.status = 'active'

          ORDER BY t.departure_at ASC
        `,
        [
          agencyId,
          route.route_id,
        ]
      )

      const trips = []

      // 5. Get segment prices for each trip.

      for (const trip of tripRows) {
        const [segmentPrices] = await pool.execute(
          `
            SELECT
              tsp.id AS segment_price_id,

              tsp.from_route_stop_id,
              tsp.to_route_stop_id,

              tsp.price,
              tsp.currency,

              from_stop.stop_order AS from_stop_order,
              to_stop.stop_order AS to_stop_order,

              from_station.name AS from_station_name,
              from_station.city AS from_city,

              to_station.name AS to_station_name,
              to_station.city AS to_city

            FROM trip_segment_prices tsp

            INNER JOIN route_stops from_stop
              ON from_stop.id = tsp.from_route_stop_id
              AND from_stop.route_id = ?

            INNER JOIN stations from_station
              ON from_station.id = from_stop.station_id

            INNER JOIN route_stops to_stop
              ON to_stop.id = tsp.to_route_stop_id
              AND to_stop.route_id = ?

            INNER JOIN stations to_station
              ON to_station.id = to_stop.station_id

            WHERE
              tsp.trip_id = ?
              AND from_stop.stop_order < to_stop.stop_order

            ORDER BY
              from_stop.stop_order ASC,
              to_stop.stop_order ASC
          `,
          [
            route.route_id,
            route.route_id,
            trip.trip_id,
          ]
        )

        trips.push({
          ...trip,
          segment_prices: segmentPrices,
        })
      }

      routes.push({
        ...route,
        stops,
        trips,
      })
    }

    return res.status(200).json({
      success: true,

      data: {
        agency,
        routes,
        total_routes: routes.length,
      },
    })
  } catch (error) {
    console.error('Public agency routes error:', error)
    next(error)
  }
})

export default router
