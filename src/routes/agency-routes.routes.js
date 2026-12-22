
import { Router } from 'express'
import { randomUUID } from 'node:crypto'

import pool from '../config/database.js'

import {
  requireAuth,
  requireRole,
  requireTrustedOrigin,
} from '../middleware/auth.middleware.js'

// ==========================================
// ROUTER
// ==========================================

const router = Router()

router.use(
  requireAuth,
  requireRole('agency_admin')
)

// ==========================================
// HELPERS
// ==========================================

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const validRouteStatuses = [
  'active',
  'inactive',
]

function getAgencyId(req, res) {
  const agencyId = req.auth?.agencyId

  if (!agencyId) {
    res.status(403).json({
      success: false,
      message: 'Nta kigo ubarizwamo cyabonetse.',
    })

    return null
  }

  return agencyId
}

function validateRouteStops(
  stops,
  originStationId,
  destinationStationId,
  duration
) {
  if (
    !Array.isArray(stops) ||
    stops.length < 2 ||
    stops.length > 30
  ) {
    return {
      error: 'Inzira igomba kugira stations nibura 2 kandi ntirenze 30.',
    }
  }

  const stationIds = []
  const normalizedStops = []
  const usedStations = new Set()

  for (let index = 0; index < stops.length; index++) {
    const stop = stops[index]

    const stationId = stop?.station_id

    if (
      typeof stationId !== 'string' ||
      !UUID_PATTERN.test(stationId)
    ) {
      return {
        error: `Station yo ku murongo ${index + 1} ntiyemewe.`,
      }
    }

    if (usedStations.has(stationId)) {
      return {
        error: 'Station imwe ntigomba kugarukamo kabiri muri route imwe.',
      }
    }

    usedStations.add(stationId)
    stationIds.push(stationId)

    let arrivalOffset = null
    let departureOffset = null

    // ====================================
    // ORIGIN STATION
    // ====================================

    if (index === 0) {
      if (stationId !== originStationId) {
        return {
          error: 'Station ya mbere igomba kuba ari origin station.',
        }
      }

      arrivalOffset = null
      departureOffset = 0
    }

    // ====================================
    // DESTINATION STATION
    // ====================================

    else if (index === stops.length - 1) {
      if (stationId !== destinationStationId) {
        return {
          error: 'Station ya nyuma igomba kuba ari destination station.',
        }
      }

      arrivalOffset = duration
      departureOffset = null
    }

    // ====================================
    // INTERMEDIATE STATIONS
    // ====================================

    else {
      arrivalOffset = stop.arrival_offset_minutes
      departureOffset = stop.departure_offset_minutes

      if (
        !Number.isInteger(arrivalOffset) ||
        !Number.isInteger(departureOffset) ||
        arrivalOffset < 0 ||
        departureOffset < arrivalOffset ||
        departureOffset > duration
      ) {
        return {
          error: `Ibihe bya station yo ku murongo ${index + 1} ntabwo byemewe.`,
        }
      }
    }

    normalizedStops.push({
      station_id: stationId,
      stop_order: index + 1,
      arrival_offset_minutes: arrivalOffset,
      departure_offset_minutes: departureOffset,
    })
  }

  if (
    stops[0].station_id ===
    stops[stops.length - 1].station_id
  ) {
    return {
      error: 'Origin na destination ntibigomba kuba station imwe.',
    }
  }

  // ====================================
  // VALIDATE STOP TIME ORDER
  // ====================================

  let previousDeparture = 0

  for (let index = 1; index < normalizedStops.length; index++) {
    const currentStop = normalizedStops[index]

    const currentArrival =
      currentStop.arrival_offset_minutes

    if (currentArrival < previousDeparture) {
      return {
        error: 'Igihe cyo kugera kuri station ntigishobora kuba mbere yo guhaguruka kuri station yabanje.',
      }
    }

    previousDeparture =
      currentStop.departure_offset_minutes ??
      currentStop.arrival_offset_minutes
  }

  return {
    stationIds,
    normalizedStops,
  }
}

// ==========================================
// GET ACTIVE STATIONS
// GET /api/agency/routes/stations
// ==========================================

router.get('/stations', async (req, res) => {
  try {
    const agencyId = getAgencyId(req, res)

    if (!agencyId) return

    const [stations] = await pool.execute(
      `
        SELECT
          id,
          name,
          city,
          district,
          country,
          address

        FROM stations

        WHERE is_active = 1

        ORDER BY city ASC, name ASC

        LIMIT 1000
      `
    )

    return res.json({
      success: true,
      count: stations.length,
      data: stations,
    })

  } catch (error) {
    console.error(
      'Get route stations error:',
      error
    )

    return res.status(500).json({
      success: false,
      message: 'Ntibyashobotse kubona stations.',
    })
  }
})

// ==========================================
// GET ALL AGENCY ROUTES
// GET /api/agency/routes
// ==========================================

router.get('/', async (req, res) => {
  try {
    const agencyId = getAgencyId(req, res)

    if (!agencyId) return

    const search = String(
      req.query.search || ''
    ).trim()

    const status = String(
      req.query.status || ''
    ).trim()

    if (search.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Ijambo ushakisha ni rirerire cyane.',
      })
    }

    if (
      status &&
      !validRouteStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Route status ntiyemewe.',
      })
    }

    const conditions = [
      'r.agency_id = ?',
    ]

    const params = [agencyId]

    if (search) {
      conditions.push(`
        (
          r.name LIKE ?
          OR origin.name LIKE ?
          OR destination.name LIKE ?
        )
      `)

      const searchTerm = `%${search}%`

      params.push(
        searchTerm,
        searchTerm,
        searchTerm
      )
    }

    if (status) {
      conditions.push('r.status = ?')
      params.push(status)
    }

    const [routes] = await pool.execute(
      `
        SELECT
          r.id,
          r.agency_id,
          r.name,
          r.origin_station_id,
          r.destination_station_id,
          r.estimated_duration_minutes,
          r.status,
          r.created_at,
          r.updated_at,

          origin.name AS origin_station_name,
          origin.city AS origin_city,

          destination.name AS destination_station_name,
          destination.city AS destination_city,

          (
            SELECT COUNT(*)
            FROM route_stops rs
            WHERE rs.route_id = r.id
          ) AS total_stops

        FROM routes r

        INNER JOIN stations origin
          ON origin.id = r.origin_station_id

        INNER JOIN stations destination
          ON destination.id = r.destination_station_id

        WHERE ${conditions.join(' AND ')}

        ORDER BY r.created_at DESC

        LIMIT 200
      `,
      params
    )

    return res.json({
      success: true,
      count: routes.length,
      data: routes,
    })

  } catch (error) {
    console.error(
      'Get agency routes error:',
      error
    )

    return res.status(500).json({
      success: false,
      message: 'Ntibyashobotse kubona routes z’ikigo.',
    })
  }
})

// ==========================================
// CREATE ROUTE
// POST /api/agency/routes
// ==========================================

router.post(
  '/',
  requireTrustedOrigin,
  async (req, res) => {
    let connection
    let transactionStarted = false

    try {
      const agencyId = getAgencyId(req, res)

      if (!agencyId) return

      // ====================================
      // ROUTE INFORMATION
      // ====================================

      const name = String(
        req.body.name || ''
      ).trim()

      const originStationId =
        req.body.origin_station_id

      const destinationStationId =
        req.body.destination_station_id

      const duration =
        req.body.estimated_duration_minutes

      const stops = req.body.stops

      if (
        !name ||
        name.length > 180
      ) {
        return res.status(400).json({
          success: false,
          message: 'Andika izina rya route.',
        })
      }

      if (
        typeof originStationId !== 'string' ||
        !UUID_PATTERN.test(originStationId) ||
        typeof destinationStationId !== 'string' ||
        !UUID_PATTERN.test(destinationStationId)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Hitamo origin na destination stations zemewe.',
        })
      }

      if (
        originStationId === destinationStationId
      ) {
        return res.status(400).json({
          success: false,
          message: 'Origin na destination ntibigomba kuba station imwe.',
        })
      }

      if (
        !Number.isInteger(duration) ||
        duration < 1 ||
        duration > 100000
      ) {
        return res.status(400).json({
          success: false,
          message: 'Estimated duration ntabwo yemewe.',
        })
      }

      // ====================================
      // VALIDATE STOPS
      // ====================================

      const validation = validateRouteStops(
        stops,
        originStationId,
        destinationStationId,
        duration
      )

      if (validation.error) {
        return res.status(400).json({
          success: false,
          message: validation.error,
        })
      }

      const {
        stationIds,
        normalizedStops,
      } = validation

      // ====================================
      // START TRANSACTION
      // ====================================

      connection = await pool.getConnection()

      await connection.beginTransaction()

      transactionStarted = true

      // ====================================
      // CHECK AGENCY
      // ====================================

      const [agencyRows] = await connection.execute(
        `
          SELECT id
          FROM agencies
          WHERE id = ?
            AND status = 'approved'
          LIMIT 1
        `,
        [agencyId]
      )

      if (agencyRows.length === 0) {
        await connection.rollback()
        transactionStarted = false

        return res.status(403).json({
          success: false,
          message: 'Ikigo cyawe nticyemewe gukora routes.',
        })
      }

      // ====================================
      // VERIFY ALL STATIONS
      // ====================================

      const placeholders = stationIds
        .map(() => '?')
        .join(', ')

      const [stationRows] = await connection.execute(
        `
          SELECT id
          FROM stations
          WHERE is_active = 1
            AND id IN (${placeholders})
        `,
        stationIds
      )

      if (stationRows.length !== stationIds.length) {
        await connection.rollback()
        transactionStarted = false

        return res.status(400).json({
          success: false,
          message: 'Hari station itabaho cyangwa idakora.',
        })
      }

      // ====================================
      // INSERT ROUTE
      // ====================================

      const routeId = randomUUID()

      await connection.execute(
        `
          INSERT INTO routes (
            id,
            agency_id,
            name,
            origin_station_id,
            destination_station_id,
            estimated_duration_minutes,
            status,
            created_by
          )

          VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
        `,
        [
          routeId,
          agencyId,
          name,
          originStationId,
          destinationStationId,
          duration,
          req.auth.userId,
        ]
      )

      // ====================================
      // INSERT ROUTE STOPS
      // ====================================

      const createdStops = []

      for (const stop of normalizedStops) {
        const stopId = randomUUID()

        await connection.execute(
          `
            INSERT INTO route_stops (
              id,
              route_id,
              station_id,
              stop_order,
              arrival_offset_minutes,
              departure_offset_minutes
            )

            VALUES (?, ?, ?, ?, ?, ?)
          `,
          [
            stopId,
            routeId,
            stop.station_id,
            stop.stop_order,
            stop.arrival_offset_minutes,
            stop.departure_offset_minutes,
          ]
        )

        createdStops.push({
          id: stopId,
          ...stop,
        })
      }

      // ====================================
      // COMMIT
      // ====================================

      await connection.commit()

      transactionStarted = false

      return res.status(201).json({
        success: true,
        message: 'Route na stations zayo byabitswe neza.',

        data: {
          id: routeId,
          agency_id: agencyId,
          name,
          origin_station_id: originStationId,
          destination_station_id: destinationStationId,
          estimated_duration_minutes: duration,
          status: 'active',
          total_stops: createdStops.length,
          stops: createdStops,
        },
      })

    } catch (error) {
      if (connection && transactionStarted) {
        await connection.rollback()
        transactionStarted = false
      }

      console.error(
        'Create agency route error:',
        error
      )

      return res.status(500).json({
        success: false,
        message: 'Ntibyashobotse kubika route.',
      })

    } finally {
      if (connection) {
        connection.release()
      }
    }
  }
)

// ==========================================
// GET SINGLE ROUTE
// GET /api/agency/routes/:routeId
// ==========================================

router.get('/:routeId', async (req, res) => {
  try {
    const agencyId = getAgencyId(req, res)

    if (!agencyId) return

    const { routeId } = req.params

    if (!UUID_PATTERN.test(routeId)) {
      return res.status(400).json({
        success: false,
        message: 'Route ID ntabwo yemewe.',
      })
    }

    const [routeRows] = await pool.execute(
      `
        SELECT
          r.id,
          r.agency_id,
          r.name,
          r.origin_station_id,
          r.destination_station_id,
          r.estimated_duration_minutes,
          r.status,
          r.created_at,

          origin.name AS origin_station_name,
          destination.name AS destination_station_name

        FROM routes r

        INNER JOIN stations origin
          ON origin.id = r.origin_station_id

        INNER JOIN stations destination
          ON destination.id = r.destination_station_id

        WHERE r.id = ?
          AND r.agency_id = ?

        LIMIT 1
      `,
      [
        routeId,
        agencyId,
      ]
    )

    if (routeRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Route ntiyabonetse.',
      })
    }

    const [stops] = await pool.execute(
      `
        SELECT
          rs.id,
          rs.route_id,
          rs.station_id,
          rs.stop_order,
          rs.arrival_offset_minutes,
          rs.departure_offset_minutes,

          s.name AS station_name,
          s.city AS station_city,
          s.district AS station_district

        FROM route_stops rs

        INNER JOIN stations s
          ON s.id = rs.station_id

        WHERE rs.route_id = ?

        ORDER BY rs.stop_order ASC
      `,
      [routeId]
    )

    return res.json({
      success: true,

      data: {
        ...routeRows[0],
        stops,
      },
    })

  } catch (error) {
    console.error(
      'Get single agency route error:',
      error
    )

    return res.status(500).json({
      success: false,
      message: 'Ntibyashobotse kubona amakuru ya route.',
    })
  }
})

export default router
