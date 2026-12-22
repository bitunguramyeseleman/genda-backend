
import { Router } from 'express'
import { randomUUID } from 'node:crypto'

import pool from '../config/database.js'

import {
  requireAuth,
  requireRole,
  requireTrustedOrigin,
} from '../middleware/auth.middleware.js'

// ========================================
// ROUTER
// ========================================

const router = Router()

router.use(
  requireAuth,
  requireRole('agency_admin')
)

// ========================================
// HELPERS
// ========================================

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const MAX_PRICE_CENTS = 999999999999n

function apiError(status, message, extra = {}) {
  const error = new Error(message)

  error.status = status
  error.extra = extra

  return error
}

function normalizeDateTime(value) {
  if (typeof value !== 'string') {
    return null
  }

  const match = value.trim().match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/
  )

  if (!match) {
    return null
  }

  const [
    ,
    yearText,
    monthText,
    dayText,
    hourText,
    minuteText,
    secondText,
  ] = match

  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const hour = Number(hourText)
  const minute = Number(minuteText)
  const second = Number(secondText || 0)

  if (
    year < 2000 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null
  }

  const parsed = new Date(
    Date.UTC(year, month - 1, day, hour, minute, second)
  )

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day ||
    parsed.getUTCHours() !== hour ||
    parsed.getUTCMinutes() !== minute ||
    parsed.getUTCSeconds() !== second
  ) {
    return null
  }

  return (
    `${yearText}-${monthText}-${dayText} ` +
    `${hourText}:${minuteText}:${String(second).padStart(2, '0')}`
  )
}

function parsePriceToCents(value) {
  if (
    typeof value !== 'string' &&
    typeof value !== 'number'
  ) {
    return null
  }

  const raw = String(value).trim()

  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(raw)) {
    return null
  }

  const [whole, fraction = ''] = raw.split('.')

  const cents =
    BigInt(whole) * 100n +
    BigInt((fraction + '00').slice(0, 2))

  if (
    cents <= 0n ||
    cents > MAX_PRICE_CENTS
  ) {
    return null
  }

  return cents
}

function formatCents(cents) {
  const whole = cents / 100n
  const fraction = String(cents % 100n).padStart(2, '0')

  return `${whole}.${fraction}`
}

// ========================================
// GET ALL AGENCY TRIPS
// GET /api/agency/trips
// ========================================

router.get('/', async (req, res, next) => {
  try {
    const agencyId = req.auth.agencyId

    if (!agencyId) {
      return res.status(403).json({
        success: false,
        message: 'Nta kigo ubarizwamo cyabonetse.',
      })
    }

    const status = req.query.status

    const allowedStatuses = [
      'scheduled',
      'boarding',
      'departed',
      'completed',
      'cancelled',
    ]

    if (
      status !== undefined &&
      (
        typeof status !== 'string' ||
        !allowedStatuses.includes(status)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Trip status ntabwo yemewe.',
      })
    }

    const conditions = [
      't.agency_id = ?',
    ]

    const params = [agencyId]

    if (status) {
      conditions.push('t.status = ?')
      params.push(status)
    }

    const [trips] = await pool.execute(
      `
        SELECT
          t.id,
          t.agency_id,
          t.route_id,
          t.bus_id,

          r.name AS route_name,

          origin.name AS origin_station_name,
          destination.name AS destination_station_name,

          b.plate_number,
          b.bus_name,
          b.bus_type,

          t.departure_at,
          t.arrival_at,
          t.base_price,
          t.currency,
          t.status,
          t.created_at,

          (
            SELECT COUNT(*)
            FROM trip_seats ts
            WHERE ts.trip_id = t.id
          ) AS total_seats,

          (
            SELECT COUNT(*)
            FROM trip_seats ts
            WHERE ts.trip_id = t.id
              AND ts.status = 'available'
          ) AS available_seats,

          (
            SELECT COUNT(*)
            FROM trip_seats ts
            WHERE ts.trip_id = t.id
              AND ts.status = 'blocked'
          ) AS blocked_seats

        FROM trips t

        INNER JOIN routes r
          ON r.id = t.route_id

        INNER JOIN buses b
          ON b.id = t.bus_id

        INNER JOIN stations origin
          ON origin.id = r.origin_station_id

        INNER JOIN stations destination
          ON destination.id = r.destination_station_id

        WHERE ${conditions.join(' AND ')}

        ORDER BY t.departure_at ASC

        LIMIT 200
      `,
      params
    )

    return res.json({
      success: true,
      count: trips.length,
      data: trips,
    })

  } catch (error) {
    next(error)
  }
})

// ========================================
// GET ONE TRIP DETAILS
// GET /api/agency/trips/:tripId
// ========================================

router.get('/:tripId', async (req, res, next) => {
  try {
    const agencyId = req.auth.agencyId
    const { tripId } = req.params

    if (!UUID_PATTERN.test(tripId)) {
      return res.status(400).json({
        success: false,
        message: 'Trip ID ntabwo yemewe.',
      })
    }

    const [trips] = await pool.execute(
      `
        SELECT
          t.id,
          t.agency_id,
          t.route_id,
          t.bus_id,

          r.name AS route_name,

          origin.name AS origin_station_name,
          destination.name AS destination_station_name,

          b.plate_number,
          b.bus_name,
          b.bus_type,

          t.departure_at,
          t.arrival_at,
          t.base_price,
          t.currency,
          t.status,
          t.created_at,
          t.updated_at

        FROM trips t

        INNER JOIN routes r
          ON r.id = t.route_id

        INNER JOIN buses b
          ON b.id = t.bus_id

        INNER JOIN stations origin
          ON origin.id = r.origin_station_id

        INNER JOIN stations destination
          ON destination.id = r.destination_station_id

        WHERE t.id = ?
          AND t.agency_id = ?

        LIMIT 1
      `,
      [tripId, agencyId]
    )

    if (trips.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Urugendo ntiwabonetse.',
      })
    }

    // Get route stops

    const [stops] = await pool.execute(
      `
        SELECT
          rs.id,
          rs.station_id,
          s.name AS station_name,
          s.city,
          rs.stop_order,
          rs.arrival_offset_minutes,
          rs.departure_offset_minutes

        FROM route_stops rs

        INNER JOIN stations s
          ON s.id = rs.station_id

        WHERE rs.route_id = ?

        ORDER BY rs.stop_order ASC
      `,
      [trips[0].route_id]
    )

    // Get prices between adjacent route stops

    const [segmentPrices] = await pool.execute(
      `
        SELECT
          p.id,
          p.from_route_stop_id,
          p.to_route_stop_id,
          p.price,
          p.currency,

          fromStop.stop_order AS from_stop_order,
          toStop.stop_order AS to_stop_order,

          fromStation.name AS from_station_name,
          toStation.name AS to_station_name

        FROM trip_segment_prices p

        INNER JOIN route_stops fromStop
          ON fromStop.id = p.from_route_stop_id

        INNER JOIN route_stops toStop
          ON toStop.id = p.to_route_stop_id

        INNER JOIN stations fromStation
          ON fromStation.id = fromStop.station_id

        INNER JOIN stations toStation
          ON toStation.id = toStop.station_id

        WHERE p.trip_id = ?

        ORDER BY fromStop.stop_order ASC
      `,
      [tripId]
    )

    // Get the registered agency routes used to compose this trip.

    const [sourceRoutes] = await pool.execute(
      `
        SELECT
          trs.id,
          trs.route_id,
          trs.segment_order,
          trs.route_name_snapshot,
          trs.price,
          trs.currency,
          origin.name AS origin_station_name,
          destination.name AS destination_station_name
        FROM trip_route_segments trs
        INNER JOIN routes sourceRoute
          ON sourceRoute.id = trs.route_id
        INNER JOIN stations origin
          ON origin.id = sourceRoute.origin_station_id
        INNER JOIN stations destination
          ON destination.id = sourceRoute.destination_station_id
        WHERE trs.trip_id = ?
        ORDER BY trs.segment_order ASC
      `,
      [tripId]
    )

    // Get trip seats

    const [seats] = await pool.execute(
      `
        SELECT
          ts.id AS trip_seat_id,
          ts.status,

          bs.id AS bus_seat_id,
          bs.seat_number,
          bs.seat_type,
          bs.seat_row,
          bs.seat_column

        FROM trip_seats ts

        INNER JOIN bus_seats bs
          ON bs.id = ts.bus_seat_id

        WHERE ts.trip_id = ?

        ORDER BY
          bs.seat_row IS NULL,
          bs.seat_row,
          bs.seat_column IS NULL,
          bs.seat_column,
          bs.seat_number
      `,
      [tripId]
    )

    return res.json({
      success: true,

      data: {
        ...trips[0],

        stops,
        segmentPrices,
        sourceRoutes,
        seats,
      },
    })

  } catch (error) {
    next(error)
  }
})

// ========================================
// CREATE TRIP
// POST /api/agency/trips
// ========================================

router.post(
  '/',
  requireTrustedOrigin,
  async (req, res, next) => {
    let connection
    let transactionStarted = false

    try {
      const agencyId = req.auth.agencyId
      const userId = req.auth.userId
      const { routeIds, busId, departureAt, arrivalAt } = req.body

      if (
        !Array.isArray(routeIds) ||
        routeIds.length < 1 ||
        routeIds.length > 20 ||
        routeIds.some((id) => !UUID_PATTERN.test(id || '')) ||
        new Set(routeIds).size !== routeIds.length
      ) {
        return res.status(400).json({
          success: false,
          message: 'Hitamo routes nibura imwe, kandi uzishyire mu rutonde rwazo nyarwo.',
        })
      }

      if (!UUID_PATTERN.test(busId || '')) {
        return res.status(400).json({
          success: false,
          message: 'Hitamo imodoka yemewe.',
        })
      }

      const normalizedDeparture = normalizeDateTime(departureAt)
      const normalizedArrival = normalizeDateTime(arrivalAt)

      if (!normalizedDeparture || !normalizedArrival) {
        return res.status(400).json({
          success: false,
          message: 'Departure cyangwa arrival date/time ntabwo byemewe.',
        })
      }

      if (normalizedArrival <= normalizedDeparture) {
        return res.status(400).json({
          success: false,
          message: 'Arrival time igomba kuba nyuma ya departure time.',
        })
      }

      connection = await pool.getConnection()
      await connection.beginTransaction()
      transactionStarted = true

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
        throw apiError(403, 'Ikigo cyawe nticyemewe gukora trips.')
      }

      // Lock the bus. This also serializes trip creation for this bus.
      const [busRows] = await connection.execute(
        `
          SELECT id, agency_id, status
          FROM buses
          WHERE id = ?
            AND agency_id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [busId, agencyId]
      )

      if (busRows.length === 0) {
        throw apiError(404, 'Imodoka wahisemo ntiyabonetse mu kigo cyawe.')
      }

      if (busRows[0].status !== 'active') {
        throw apiError(409, 'Iyi modoka ntabwo iri active. Hitamo indi modoka.')
      }

      const [clockRows] = await connection.query(
        `SELECT DATE_FORMAT(NOW(), '%Y-%m-%d %H:%i:%s') AS database_now`
      )

      if (normalizedDeparture <= clockRows[0].database_now) {
        throw apiError(400, 'Departure time igomba kuba iri mu gihe kizaza.')
      }

      const [conflictingTrips] = await connection.execute(
        `
          SELECT id
          FROM trips
          WHERE bus_id = ?
            AND status IN ('scheduled', 'boarding', 'departed')
            AND departure_at < ?
            AND arrival_at > ?
          LIMIT 1
        `,
        [busId, normalizedArrival, normalizedDeparture]
      )

      if (conflictingTrips.length > 0) {
        throw apiError(409, 'Iyi modoka isanzwe ifite urundi rugendo ruhurirana n’ibihe wahisemo.')
      }

      // Fetch all selected route templates belonging to this agency.
      const routePlaceholders = routeIds.map(() => '?').join(', ')
      const [routeRows] = await connection.execute(
        `
          SELECT
            id,
            agency_id,
            name,
            origin_station_id,
            destination_station_id,
            estimated_duration_minutes,
            status
          FROM routes
          WHERE agency_id = ?
            AND COALESCE(is_system_generated, 0) = 0
            AND id IN (${routePlaceholders})
          FOR UPDATE
        `,
        [agencyId, ...routeIds]
      )

      if (routeRows.length !== routeIds.length) {
        throw apiError(404, 'Hari route utabonye cyangwa itari mu kigo cyawe.')
      }

      const routeById = new Map(routeRows.map((route) => [route.id, route]))
      const selectedRouteRows = routeIds.map((id) => routeById.get(id))

      const pathStops = []
      const pathSegmentPrices = []
      const tripRouteSnapshots = []
      const usedStationIds = new Set()
      let totalPriceCents = 0n
      let totalDuration = 0
      let everyRouteHasDuration = true

      for (let routeIndex = 0; routeIndex < selectedRouteRows.length; routeIndex += 1) {
        const route = selectedRouteRows[routeIndex]

        if (route.status !== 'active') {
          throw apiError(409, `Route "${route.name}" ntabwo iri active.`)
        }

        const [routeStops] = await connection.execute(
          `
            SELECT
              rs.id,
              rs.station_id,
              rs.stop_order,
              rs.arrival_offset_minutes,
              rs.departure_offset_minutes,
              s.name AS station_name,
              s.city
            FROM route_stops rs
            INNER JOIN stations s
              ON s.id = rs.station_id
              AND s.is_active = 1
            WHERE rs.route_id = ?
            ORDER BY rs.stop_order ASC
            FOR UPDATE
          `,
          [route.id]
        )

        if (
          routeStops.length < 2 ||
          routeStops[0].station_id !== route.origin_station_id ||
          routeStops[routeStops.length - 1].station_id !== route.destination_station_id
        ) {
          throw apiError(409, `Amagaraje ya route "${route.name}" ntabwo yuzuye neza.`)
        }

        const [savedPrices] = await connection.execute(
          `
            SELECT
              p.from_route_stop_id,
              p.to_route_stop_id,
              p.price,
              p.currency,
              fromStop.stop_order AS from_stop_order,
              toStop.stop_order AS to_stop_order
            FROM agency_route_segment_prices p
            INNER JOIN route_stops fromStop
              ON fromStop.id = p.from_route_stop_id
              AND fromStop.route_id = p.route_id
            INNER JOIN route_stops toStop
              ON toStop.id = p.to_route_stop_id
              AND toStop.route_id = p.route_id
            WHERE p.route_id = ?
            ORDER BY fromStop.stop_order ASC
            FOR UPDATE
          `,
          [route.id]
        )

        if (savedPrices.length !== routeStops.length - 1) {
          throw apiError(409, `Ibiciro bya route "${route.name}" ntibiruzura. Banza ubishyire muri Routes Management.`)
        }

        const routePriceParts = []
        for (let stopIndex = 0; stopIndex < routeStops.length - 1; stopIndex += 1) {
          const priceRow = savedPrices[stopIndex]
          const fromStop = routeStops[stopIndex]
          const toStop = routeStops[stopIndex + 1]
          const cents = parsePriceToCents(String(priceRow?.price ?? ''))

          if (
            !priceRow ||
            priceRow.from_route_stop_id !== fromStop.id ||
            priceRow.to_route_stop_id !== toStop.id ||
            priceRow.currency !== 'RWF' ||
            cents === null
          ) {
            throw apiError(409, `Igiciro kiri muri route "${route.name}" ntabwo cyemewe cyangwa ntikurikirana neza.`)
          }

          routePriceParts.push(cents)
          pathSegmentPrices.push(cents)
          totalPriceCents += cents
        }

        if (routeIndex === 0) {
          for (const stop of routeStops) {
            if (usedStationIds.has(stop.station_id)) {
              throw apiError(400, 'Route zatoranyijwe zisubiramo station imwe. Reba urutonde rwazo.')
            }
            usedStationIds.add(stop.station_id)
            pathStops.push(stop)
          }
        } else {
          const previousLast = pathStops[pathStops.length - 1]
          const currentFirst = routeStops[0]

          if (previousLast.station_id !== currentFirst.station_id) {
            throw apiError(
              400,
              `Routes ntizikurikirana: route "${route.name}" igomba gutangirira kuri ${previousLast.station_name}.`
            )
          }

          for (const stop of routeStops.slice(1)) {
            if (usedStationIds.has(stop.station_id)) {
              throw apiError(400, 'Urutonde rw’inzira rugize loop cyangwa rusubiramo station. Ongera urutonde rwa routes.')
            }
            usedStationIds.add(stop.station_id)
            pathStops.push(stop)
          }
        }

        if (route.estimated_duration_minutes == null) {
          everyRouteHasDuration = false
        } else {
          totalDuration += Number(route.estimated_duration_minutes)
        }

        const routeTotalCents = routePriceParts.reduce((sum, item) => sum + item, 0n)
        tripRouteSnapshots.push({
          routeId: route.id,
          routeName: route.name,
          segmentOrder: routeIndex + 1,
          price: formatCents(routeTotalCents),
        })
      }

      if (pathStops.length < 2 || pathStops.length > 100) {
        throw apiError(400, 'Urugendo rugomba kugira amagaraje hagati ya 2 na 100.')
      }

      if (totalPriceCents <= 0n || totalPriceCents > MAX_PRICE_CENTS) {
        throw apiError(400, 'Igiteranyo cy’ibiciro kirenze igipimo cyemewe.')
      }

      const [busSeats] = await connection.execute(
        `
          SELECT id, seat_number
          FROM bus_seats
          WHERE bus_id = ?
            AND is_active = 1
          ORDER BY
            seat_row IS NULL,
            seat_row,
            seat_column IS NULL,
            seat_column,
            seat_number
          FOR UPDATE
        `,
        [busId]
      )

      if (busSeats.length === 0) {
        throw apiError(409, 'Iyi modoka nta myanya active ifite. Banza wongere imyanya yayo.')
      }

      // Create an internal trip route so existing passenger search,
      // booking, ticket and seat-overlap logic continues to use one ordered path.
      const tripId = randomUUID()
      const generatedRouteId = randomUUID()
      const originStation = pathStops[0]
      const destinationStation = pathStops[pathStops.length - 1]
      const generatedRouteName = `${originStation.station_name} - ${destinationStation.station_name}`.slice(0, 180)
      const estimatedDuration = everyRouteHasDuration && totalDuration > 0
        ? totalDuration
        : null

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
            created_by,
            is_system_generated
          )
          VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 1)
        `,
        [
          generatedRouteId,
          agencyId,
          generatedRouteName,
          originStation.station_id,
          destinationStation.station_id,
          estimatedDuration,
          userId,
        ]
      )

      const generatedStopIds = []
      for (let index = 0; index < pathStops.length; index += 1) {
        const sourceStop = pathStops[index]
        const generatedStopId = randomUUID()
        generatedStopIds.push(generatedStopId)

        const isFirst = index === 0
        const isLast = index === pathStops.length - 1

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
            generatedStopId,
            generatedRouteId,
            sourceStop.station_id,
            index + 1,
            isLast && estimatedDuration ? estimatedDuration : null,
            isFirst ? 0 : null,
          ]
        )
      }

      const totalBasePrice = formatCents(totalPriceCents)
      await connection.execute(
        `
          INSERT INTO trips (
            id,
            agency_id,
            route_id,
            bus_id,
            departure_at,
            arrival_at,
            base_price,
            currency,
            status,
            created_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, 'RWF', 'scheduled', ?)
        `,
        [
          tripId,
          agencyId,
          generatedRouteId,
          busId,
          normalizedDeparture,
          normalizedArrival,
          totalBasePrice,
          userId,
        ]
      )

      for (let index = 0; index < pathSegmentPrices.length; index += 1) {
        await connection.execute(
          `
            INSERT INTO trip_segment_prices (
              id,
              trip_id,
              from_route_stop_id,
              to_route_stop_id,
              price,
              currency
            )
            VALUES (?, ?, ?, ?, ?, 'RWF')
          `,
          [
            randomUUID(),
            tripId,
            generatedStopIds[index],
            generatedStopIds[index + 1],
            formatCents(pathSegmentPrices[index]),
          ]
        )
      }

      for (const sourceRoute of tripRouteSnapshots) {
        await connection.execute(
          `
            INSERT INTO trip_route_segments (
              id,
              trip_id,
              route_id,
              segment_order,
              route_name_snapshot,
              price,
              currency
            )
            VALUES (?, ?, ?, ?, ?, ?, 'RWF')
          `,
          [
            randomUUID(),
            tripId,
            sourceRoute.routeId,
            sourceRoute.segmentOrder,
            sourceRoute.routeName,
            sourceRoute.price,
          ]
        )
      }

      for (const busSeat of busSeats) {
        await connection.execute(
          `
            INSERT INTO trip_seats (id, trip_id, bus_seat_id, status)
            VALUES (?, ?, ?, 'available')
          `,
          [randomUUID(), tripId, busSeat.id]
        )
      }

      await connection.commit()
      transactionStarted = false

      return res.status(201).json({
        success: true,
        message: 'Urugendo, routes zarugize, ibiciro n’imyanya yarwo byabitswe neza.',
        data: {
          tripId,
          routeId: generatedRouteId,
          sourceRouteIds: routeIds,
          busId,
          departureAt: normalizedDeparture,
          arrivalAt: normalizedArrival,
          basePrice: totalBasePrice,
          currency: 'RWF',
          totalSegments: pathSegmentPrices.length,
          totalRoutes: routeIds.length,
          totalStops: pathStops.length,
          totalSeats: busSeats.length,
          status: 'scheduled',
        },
      })
    } catch (error) {
      if (connection && transactionStarted) {
        try {
          await connection.rollback()
        } catch (rollbackError) {
          console.error('Create trip rollback error:', rollbackError)
        }
        transactionStarted = false
      }

      if (error.status) {
        return res.status(error.status).json({
          success: false,
          message: error.message,
        })
      }

      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          success: false,
          message: 'Hari amakuru asanzwe ari muri database.',
        })
      }

      console.error('Create agency trip error:', error)
      next(error)
    } finally {
      if (connection) connection.release()
    }
  }
)

export default router
