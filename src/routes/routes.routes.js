import { Router } from 'express'
import { randomUUID } from 'node:crypto'

import pool from '../config/database.js'

import {
  requireAuth,
  requireRole,
  requireTrustedOrigin,
} from '../middleware/auth.middleware.js'

const router = Router()

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

router.use(requireAuth, requireRole('agency_admin'))

function apiError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function validOffset(value) {
  return (
    value === null ||
    value === undefined ||
    (Number.isInteger(value) && value >= 0)
  )
}

function normalizePrice(value) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return null
  }

  const raw = String(value).trim()
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(raw)) return null

  const amount = Number(raw)
  if (!Number.isFinite(amount) || amount <= 0 || amount > 9999999999.99) {
    return null
  }

  return amount.toFixed(2)
}

function validateStops(stops, originStationId, destinationStationId) {
  if (!Array.isArray(stops) || stops.length < 2 || stops.length > 30) {
    return 'Route igomba kugira stops nibura 2 kandi ntizirenge 30.'
  }

  const stationIds = []

  for (const stop of stops) {
    if (
      !stop ||
      typeof stop.stationId !== 'string' ||
      !UUID_PATTERN.test(stop.stationId) ||
      !validOffset(stop.arrivalOffsetMinutes) ||
      !validOffset(stop.departureOffsetMinutes)
    ) {
      return 'Amakuru ya stops ntabwo yuzuye cyangwa yemewe.'
    }

    if (
      stop.arrivalOffsetMinutes != null &&
      stop.departureOffsetMinutes != null &&
      stop.departureOffsetMinutes < stop.arrivalOffsetMinutes
    ) {
      return 'Departure offset ntishobora kuba mbere ya arrival offset.'
    }

    stationIds.push(stop.stationId)
  }

  if (
    stationIds[0] !== originStationId ||
    stationIds[stationIds.length - 1] !== destinationStationId
  ) {
    return 'Stop ya mbere igomba kuba origin, iya nyuma ikaba destination.'
  }

  if (new Set(stationIds).size !== stationIds.length) {
    return 'Gare imwe ntishobora gusubirwamo muri route imwe.'
  }

  let previousDeparture = null
  for (const stop of stops) {
    const arrival = stop.arrivalOffsetMinutes ?? null
    const departure = stop.departureOffsetMinutes ?? null

    if (arrival !== null && previousDeparture !== null && arrival < previousDeparture) {
      return 'Igihe cya stops kigomba gukurikirana neza.'
    }

    if (departure !== null) previousDeparture = departure
    else if (arrival !== null) previousDeparture = arrival
  }

  return null
}

function validateSegmentPrices(segmentPrices, stops) {
  if (!Array.isArray(segmentPrices) || segmentPrices.length !== stops.length - 1) {
    return 'Shyiramo igiciro cya buri gice kiri hagati ya stations zikurikirana.'
  }

  for (let index = 0; index < stops.length - 1; index += 1) {
    const item = segmentPrices[index]
    if (
      !item ||
      item.fromStationId !== stops[index].stationId ||
      item.toStationId !== stops[index + 1].stationId ||
      !normalizePrice(item.price)
    ) {
      return `Igiciro kiri hagati ya station ${index + 1} na ${index + 2} ntabwo cyemewe.`
    }
  }

  return null
}

async function getRouteStops(connection, routeId, lock = false) {
  const [stops] = await connection.execute(
    `
      SELECT
        rs.id,
        rs.station_id,
        rs.stop_order,
        rs.arrival_offset_minutes,
        rs.departure_offset_minutes,
        s.name AS station_name,
        s.city,
        s.district
      FROM route_stops rs
      INNER JOIN stations s ON s.id = rs.station_id
      WHERE rs.route_id = ?
      ORDER BY rs.stop_order ASC
      ${lock ? 'FOR UPDATE' : ''}
    `,
    [routeId],
  )

  return stops
}

async function replaceRoutePrices(connection, routeId, stops, segmentPrices) {
  const validationError = validateSegmentPrices(
    segmentPrices,
    stops.map((stop) => ({ stationId: stop.station_id })),
  )

  if (validationError) throw apiError(400, validationError)

  await connection.execute(
    'DELETE FROM agency_route_segment_prices WHERE route_id = ?',
    [routeId],
  )

  for (let index = 0; index < stops.length - 1; index += 1) {
    await connection.execute(
      `
        INSERT INTO agency_route_segment_prices (
          id,
          route_id,
          from_route_stop_id,
          to_route_stop_id,
          price,
          currency
        )
        VALUES (?, ?, ?, ?, ?, 'RWF')
      `,
      [
        randomUUID(),
        routeId,
        stops[index].id,
        stops[index + 1].id,
        normalizePrice(segmentPrices[index].price),
      ],
    )
  }
}

// GET /api/agency/routes
// Returns only the reusable route templates entered by this agency.
router.get('/', async (req, res, next) => {
  try {
    const agencyId = req.auth.agencyId

    const [routes] = await pool.execute(
      `
        SELECT
          r.id,
          r.agency_id,
          r.name,
          r.origin_station_id,
          origin.name AS origin_station_name,
          origin.city AS origin_city,
          r.destination_station_id,
          destination.name AS destination_station_name,
          destination.city AS destination_city,
          r.estimated_duration_minutes,
          r.status,
          r.created_at,
          (
            SELECT COUNT(*)
            FROM route_stops rs
            WHERE rs.route_id = r.id
          ) AS total_stops,
          (
            SELECT COUNT(*)
            FROM agency_route_segment_prices p
            WHERE p.route_id = r.id
          ) AS priced_segments,
          (
            SELECT COUNT(*)
            FROM route_stops rs
            WHERE rs.route_id = r.id
          ) - 1 AS required_segments,
          (
            SELECT COALESCE(SUM(p.price), 0)
            FROM agency_route_segment_prices p
            WHERE p.route_id = r.id
          ) AS route_price,
          (
            (
              SELECT COUNT(DISTINCT trs.trip_id)
              FROM trip_route_segments trs
              WHERE trs.route_id = r.id
            ) + (
              SELECT COUNT(*)
              FROM trips legacy_trip
              WHERE legacy_trip.route_id = r.id
            )
          ) AS total_trips,
          CASE
            WHEN (
              SELECT COUNT(*)
              FROM agency_route_segment_prices p
              WHERE p.route_id = r.id
            ) = (
              SELECT GREATEST(COUNT(*) - 1, 0)
              FROM route_stops rs
              WHERE rs.route_id = r.id
            )
            THEN 1 ELSE 0
          END AS is_fully_priced
        FROM routes r
        INNER JOIN stations origin ON origin.id = r.origin_station_id
        INNER JOIN stations destination ON destination.id = r.destination_station_id
        WHERE r.agency_id = ?
          AND COALESCE(r.is_system_generated, 0) = 0
        ORDER BY r.created_at DESC
      `,
      [agencyId],
    )

    return res.json({ success: true, count: routes.length, data: routes })
  } catch (error) {
    next(error)
  }
})

// GET /api/agency/routes/:routeId
router.get('/:routeId', async (req, res, next) => {
  try {
    const { routeId } = req.params
    const agencyId = req.auth.agencyId

    if (!UUID_PATTERN.test(routeId)) {
      return res.status(400).json({ success: false, message: 'Route ID ntabwo yemewe.' })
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
          origin.name AS origin_station_name,
          destination.name AS destination_station_name,
          (
            (
              SELECT COUNT(DISTINCT trs.trip_id)
              FROM trip_route_segments trs
              WHERE trs.route_id = r.id
            ) + (
              SELECT COUNT(*)
              FROM trips legacy_trip
              WHERE legacy_trip.route_id = r.id
            )
          ) AS total_trips
        FROM routes r
        INNER JOIN stations origin ON origin.id = r.origin_station_id
        INNER JOIN stations destination ON destination.id = r.destination_station_id
        WHERE r.id = ?
          AND r.agency_id = ?
          AND COALESCE(r.is_system_generated, 0) = 0
        LIMIT 1
      `,
      [routeId, agencyId],
    )

    if (routes.length === 0) {
      return res.status(404).json({ success: false, message: 'Route ntiyabonetse.' })
    }

    const [stops] = await pool.execute(
      `
        SELECT
          rs.id,
          rs.station_id,
          s.name AS station_name,
          s.city,
          s.district,
          rs.stop_order,
          rs.arrival_offset_minutes,
          rs.departure_offset_minutes
        FROM route_stops rs
        INNER JOIN stations s ON s.id = rs.station_id
        WHERE rs.route_id = ?
        ORDER BY rs.stop_order ASC
      `,
      [routeId],
    )

    const [segmentPrices] = await pool.execute(
      `
        SELECT
          p.id,
          p.route_id,
          p.from_route_stop_id,
          p.to_route_stop_id,
          from_stop.station_id AS from_station_id,
          to_stop.station_id AS to_station_id,
          from_stop.stop_order AS from_stop_order,
          to_stop.stop_order AS to_stop_order,
          from_station.name AS from_station_name,
          from_station.city AS from_city,
          to_station.name AS to_station_name,
          to_station.city AS to_city,
          p.price,
          p.currency
        FROM agency_route_segment_prices p
        INNER JOIN route_stops from_stop
          ON from_stop.id = p.from_route_stop_id
          AND from_stop.route_id = p.route_id
        INNER JOIN route_stops to_stop
          ON to_stop.id = p.to_route_stop_id
          AND to_stop.route_id = p.route_id
        INNER JOIN stations from_station ON from_station.id = from_stop.station_id
        INNER JOIN stations to_station ON to_station.id = to_stop.station_id
        WHERE p.route_id = ?
        ORDER BY from_stop.stop_order ASC
      `,
      [routeId],
    )

    return res.json({
      success: true,
      data: { ...routes[0], stops, segmentPrices },
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/agency/routes
// The agency saves route stops and their fares once, before publishing trips.
router.post('/', requireTrustedOrigin, async (req, res, next) => {
  let connection

  try {
    const agencyId = req.auth.agencyId
    const userId = req.auth.userId
    const {
      name,
      originStationId,
      destinationStationId,
      estimatedDurationMinutes,
      stops,
      segmentPrices,
    } = req.body

    if (typeof name !== 'string' || name.trim().length < 3 || name.trim().length > 180) {
      return res.status(400).json({ success: false, message: 'Izina rya route rigomba kuba hagati y’inyuguti 3 na 180.' })
    }

    if (
      !UUID_PATTERN.test(originStationId || '') ||
      !UUID_PATTERN.test(destinationStationId || '') ||
      originStationId === destinationStationId
    ) {
      return res.status(400).json({ success: false, message: 'Hitamo origin na destination stations byemewe.' })
    }

    if (
      estimatedDurationMinutes !== null &&
      estimatedDurationMinutes !== undefined &&
      (!Number.isInteger(estimatedDurationMinutes) || estimatedDurationMinutes < 1)
    ) {
      return res.status(400).json({ success: false, message: 'Estimated duration ntabwo yemewe.' })
    }

    const stopsError = validateStops(stops, originStationId, destinationStationId)
    if (stopsError) return res.status(400).json({ success: false, message: stopsError })

    const pricesError = validateSegmentPrices(segmentPrices, stops)
    if (pricesError) return res.status(400).json({ success: false, message: pricesError })

    connection = await pool.getConnection()
    await connection.beginTransaction()

    const [agencyRows] = await connection.execute(
      `SELECT id FROM agencies WHERE id = ? AND status = 'approved' LIMIT 1`,
      [agencyId],
    )

    if (agencyRows.length === 0) throw apiError(403, 'Agency yawe ntabwo yemewe gukora routes.')

    const stationIds = stops.map((stop) => stop.stationId)
    const placeholders = stationIds.map(() => '?').join(', ')
    const [stationRows] = await connection.execute(
      `SELECT id FROM stations WHERE is_active = 1 AND id IN (${placeholders})`,
      stationIds,
    )

    if (stationRows.length !== stationIds.length) {
      throw apiError(400, 'Hari gare itabonetse cyangwa idakora.')
    }

    const routeId = randomUUID()
    await connection.execute(
      `
        INSERT INTO routes (
          id, agency_id, name, origin_station_id,
          destination_station_id, estimated_duration_minutes,
          status, created_by, is_system_generated
        )
        VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 0)
      `,
      [routeId, agencyId, name.trim(), originStationId, destinationStationId, estimatedDurationMinutes ?? null, userId],
    )

    const insertedStops = []
    for (let index = 0; index < stops.length; index += 1) {
      const stop = stops[index]
      const stopId = randomUUID()
      insertedStops.push({ id: stopId, station_id: stop.stationId })

      await connection.execute(
        `
          INSERT INTO route_stops (
            id, route_id, station_id, stop_order,
            arrival_offset_minutes, departure_offset_minutes
          )
          VALUES (?, ?, ?, ?, ?, ?)
        `,
        [stopId, routeId, stop.stationId, index + 1, stop.arrivalOffsetMinutes ?? null, stop.departureOffsetMinutes ?? null],
      )
    }

    await replaceRoutePrices(connection, routeId, insertedStops, segmentPrices)
    await connection.commit()

    return res.status(201).json({
      success: true,
      message: 'Route, amagaraje n’ibiciro byayo byabitswe neza.',
      data: { routeId, name: name.trim(), totalStops: stops.length, totalSegments: stops.length - 1 },
    })
  } catch (error) {
    if (connection) {
      try { await connection.rollback() } catch { /* ignore rollback errors */ }
    }
    if (error.status) return res.status(error.status).json({ success: false, message: error.message })
    next(error)
  } finally {
    if (connection) connection.release()
  }
})

// PATCH /api/agency/routes/:routeId
// Updates route details and, when supplied, its saved fares.
router.patch('/:routeId', requireTrustedOrigin, async (req, res, next) => {
  let connection

  try {
    const { routeId } = req.params
    const agencyId = req.auth.agencyId
    const { name, estimatedDurationMinutes, segmentPrices } = req.body

    if (!UUID_PATTERN.test(routeId)) {
      return res.status(400).json({ success: false, message: 'Route ID ntabwo yemewe.' })
    }

    if (name !== undefined && (typeof name !== 'string' || name.trim().length < 3 || name.trim().length > 180)) {
      return res.status(400).json({ success: false, message: 'Izina rya route rigomba kuba hagati y’inyuguti 3 na 180.' })
    }

    if (
      estimatedDurationMinutes !== undefined &&
      estimatedDurationMinutes !== null &&
      (!Number.isInteger(estimatedDurationMinutes) || estimatedDurationMinutes < 1)
    ) {
      return res.status(400).json({ success: false, message: 'Estimated duration ntabwo yemewe.' })
    }

    if (name === undefined && estimatedDurationMinutes === undefined && segmentPrices === undefined) {
      return res.status(400).json({ success: false, message: 'Nta makuru mashya watanze ngo ahindurwe.' })
    }

    connection = await pool.getConnection()
    await connection.beginTransaction()

    const [routeRows] = await connection.execute(
      `SELECT id FROM routes WHERE id = ? AND agency_id = ? AND COALESCE(is_system_generated, 0) = 0 LIMIT 1 FOR UPDATE`,
      [routeId, agencyId],
    )

    if (routeRows.length === 0) throw apiError(404, 'Route ntiyabonetse.')

    const updates = []
    const values = []
    if (name !== undefined) {
      updates.push('name = ?')
      values.push(name.trim())
    }
    if (estimatedDurationMinutes !== undefined) {
      updates.push('estimated_duration_minutes = ?')
      values.push(estimatedDurationMinutes)
    }

    if (updates.length > 0) {
      await connection.execute(
        `UPDATE routes SET ${updates.join(', ')} WHERE id = ? AND agency_id = ?`,
        [...values, routeId, agencyId],
      )
    }

    if (segmentPrices !== undefined) {
      const stops = await getRouteStops(connection, routeId, true)
      await replaceRoutePrices(connection, routeId, stops, segmentPrices)
    }

    await connection.commit()
    return res.json({ success: true, message: 'Route n’ibiciro byayo byahinduwe neza.' })
  } catch (error) {
    if (connection) {
      try { await connection.rollback() } catch { /* ignore rollback errors */ }
    }
    if (error.status) return res.status(error.status).json({ success: false, message: error.message })
    next(error)
  } finally {
    if (connection) connection.release()
  }
})

// PUT /api/agency/routes/:routeId/stops
// Replaces route stops and their prices as a single transaction.
router.put('/:routeId/stops', requireTrustedOrigin, async (req, res, next) => {
  let connection

  try {
    const { routeId } = req.params
    const agencyId = req.auth.agencyId
    const { stops, segmentPrices } = req.body

    if (!UUID_PATTERN.test(routeId)) {
      return res.status(400).json({ success: false, message: 'Route ID ntabwo yemewe.' })
    }

    if (!Array.isArray(stops) || stops.length < 2 || stops.length > 30) {
      return res.status(400).json({ success: false, message: 'Route igomba kugira stops nibura 2 kandi ntizirenge 30.' })
    }

    const stationIds = stops.map((stop) => stop?.stationId)
    if (stationIds.some((id) => typeof id !== 'string' || !UUID_PATTERN.test(id))) {
      return res.status(400).json({ success: false, message: 'Hitamo amagaraje yemewe.' })
    }

    if (new Set(stationIds).size !== stationIds.length) {
      return res.status(400).json({ success: false, message: 'Gare imwe ntishobora gusubirwamo muri route imwe.' })
    }

    const normalizedStops = stops.map((stop) => ({
      stationId: stop.stationId,
      arrivalOffsetMinutes: stop.arrivalOffsetMinutes ?? null,
      departureOffsetMinutes: stop.departureOffsetMinutes ?? null,
    }))

    for (const stop of normalizedStops) {
      if (!validOffset(stop.arrivalOffsetMinutes) || !validOffset(stop.departureOffsetMinutes)) {
        return res.status(400).json({ success: false, message: 'Amakuru y’igihe kuri stop ntabwo yemewe.' })
      }
    }

    const pricesError = validateSegmentPrices(segmentPrices, normalizedStops)
    if (pricesError) return res.status(400).json({ success: false, message: pricesError })

    connection = await pool.getConnection()
    await connection.beginTransaction()

    const [routeRows] = await connection.execute(
      `
        SELECT id
        FROM routes
        WHERE id = ?
          AND agency_id = ?
          AND COALESCE(is_system_generated, 0) = 0
        LIMIT 1
        FOR UPDATE
      `,
      [routeId, agencyId],
    )

    if (routeRows.length === 0) throw apiError(404, 'Route ntiyabonetse.')

    const [usedRows] = await connection.execute(
      `
        SELECT
          (
            (SELECT COUNT(DISTINCT trip_id)
             FROM trip_route_segments
             WHERE route_id = ?) +
            (SELECT COUNT(*)
             FROM trips
             WHERE route_id = ?)
          ) AS total
      `,
      [routeId, routeId],
    )

    if (Number(usedRows[0].total) > 0) {
      throw apiError(409, 'Ntushobora guhindura amagaraje kuko iyi route yamaze gukoreshwa muri trips. Kora route nshya.')
    }

    const placeholders = stationIds.map(() => '?').join(', ')
    const [stationRows] = await connection.execute(
      `SELECT id FROM stations WHERE is_active = 1 AND id IN (${placeholders})`,
      stationIds,
    )

    if (stationRows.length !== stationIds.length) {
      throw apiError(400, 'Hari gare itabonetse cyangwa idakora.')
    }

    await connection.execute('DELETE FROM agency_route_segment_prices WHERE route_id = ?', [routeId])
    await connection.execute('DELETE FROM route_stops WHERE route_id = ?', [routeId])

    await connection.execute(
      `UPDATE routes SET origin_station_id = ?, destination_station_id = ? WHERE id = ? AND agency_id = ?`,
      [stationIds[0], stationIds[stationIds.length - 1], routeId, agencyId],
    )

    const insertedStops = []
    for (let index = 0; index < normalizedStops.length; index += 1) {
      const stop = normalizedStops[index]
      const stopId = randomUUID()
      insertedStops.push({ id: stopId, station_id: stop.stationId })

      await connection.execute(
        `
          INSERT INTO route_stops (
            id, route_id, station_id, stop_order,
            arrival_offset_minutes, departure_offset_minutes
          )
          VALUES (?, ?, ?, ?, ?, ?)
        `,
        [stopId, routeId, stop.stationId, index + 1, stop.arrivalOffsetMinutes, stop.departureOffsetMinutes],
      )
    }

    await replaceRoutePrices(connection, routeId, insertedStops, segmentPrices)
    await connection.commit()

    return res.json({
      success: true,
      message: 'Amagaraje n’ibiciro by’inzira byahinduwe neza.',
      data: { routeId, totalStops: insertedStops.length, totalSegments: insertedStops.length - 1 },
    })
  } catch (error) {
    if (connection) {
      try { await connection.rollback() } catch { /* ignore rollback errors */ }
    }
    if (error.status) return res.status(error.status).json({ success: false, message: error.message })
    next(error)
  } finally {
    if (connection) connection.release()
  }
})

export default router
