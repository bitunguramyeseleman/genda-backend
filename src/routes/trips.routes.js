
import { Router } from 'express'
import pool from '../config/database.js'

const router = Router()

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const parsed = new Date(`${value}T00:00:00.000Z`)

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  )
}

// GET /api/trips/search
router.get('/search', async (req, res, next) => {
  try {
    const {
      originStationId,
      destinationStationId,
      date,
    } = req.query

    // Kugenzura station IDs
    if (
      typeof originStationId !== 'string' ||
      !UUID_PATTERN.test(originStationId) ||
      typeof destinationStationId !== 'string' ||
      !UUID_PATTERN.test(destinationStationId)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Hitamo gare zemewe aho uva n’aho ujya.',
      })
    }

    if (originStationId === destinationStationId) {
      return res.status(400).json({
        success: false,
        message: 'Gare uva n’iyo ujya ntibigomba kuba ari imwe.',
      })
    }

    // Kugenzura itariki niba yatanzwe
    if (date !== undefined) {
      if (
        typeof date !== 'string' ||
        !isValidDate(date)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Itariki wahisemo ntabwo yemewe.',
        })
      }
    }

    const conditions = [
      'r.origin_station_id = ?',
      'r.destination_station_id = ?',
      'r.agency_id = t.agency_id',
      "a.status = 'approved'",
      "t.status IN ('scheduled', 'boarding')",
      't.departure_at >= NOW()',
    ]

    const params = [
      originStationId,
      destinationStationId,
    ]

    if (date) {
      conditions.push('DATE(t.departure_at) = ?')
      params.push(date)
    }

    const sql = `
      SELECT
        t.id AS trip_id,

        a.id AS agency_id,
        a.name AS agency_name,

        r.id AS route_id,
        r.name AS route_name,

        origin.id AS origin_station_id,
        origin.name AS origin_station_name,

        destination.id AS destination_station_id,
        destination.name AS destination_station_name,

        b.id AS bus_id,
        b.bus_name,
        b.bus_type,

        t.departure_at,
        t.arrival_at,
        t.base_price,
        t.currency,
        t.status AS trip_status,

        (
          SELECT COUNT(*)
          FROM trip_seats ts
          WHERE ts.trip_id = t.id
            AND ts.status = 'available'
        ) AS available_seats

      FROM trips t

      INNER JOIN routes r
        ON r.id = t.route_id

      INNER JOIN agencies a
        ON a.id = t.agency_id

      INNER JOIN stations origin
        ON origin.id = r.origin_station_id

      INNER JOIN stations destination
        ON destination.id = r.destination_station_id

      INNER JOIN buses b
        ON b.id = t.bus_id
        AND b.agency_id = t.agency_id

      WHERE ${conditions.join(' AND ')}

      ORDER BY t.departure_at ASC

      LIMIT 100
    `

    const [trips] = await pool.execute(sql, params)

    return res.json({
      success: true,
      count: trips.length,
      data: trips,
    })

  } catch (error) {
    next(error)
  }
})

export default router
