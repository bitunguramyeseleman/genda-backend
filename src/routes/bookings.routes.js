
import { Router } from 'express'
import { randomBytes, randomUUID } from 'node:crypto'
import pool from '../config/database.js'
import {
  requireAuth,
  requireRole,
} from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth, requireRole('passenger'))

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const HOLD_MINUTES = 10
const MAX_SEATS_PER_BOOKING = 10

function apiError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function toCents(value) {
  const number = Number(value)

  if (!Number.isFinite(number) || number <= 0) {
    throw apiError(400, 'Igiciro nticyemewe.')
  }

  return Math.round(number * 100)
}

function fromCents(value) {
  return (value / 100).toFixed(2)
}

function createBookingReference() {
  const random = randomBytes(4).toString('hex').toUpperCase()
  return `GC-${Date.now()}-${random}`
}

// POST /api/bookings
router.post('/', async (req, res) => {
  let connection

  try {
    const {
      tripId,
      boardingRouteStopId,
      alightingRouteStopId,
      tripSeatIds,
    } = req.body

    if (
      !UUID_PATTERN.test(tripId || '') ||
      !UUID_PATTERN.test(boardingRouteStopId || '') ||
      !UUID_PATTERN.test(alightingRouteStopId || '')
    ) {
      throw apiError(400, 'Amakuru y’urugendo cyangwa aho uzurira ntiyemewe.')
    }

    if (
      !Array.isArray(tripSeatIds) ||
      tripSeatIds.length === 0 ||
      tripSeatIds.length > MAX_SEATS_PER_BOOKING
    ) {
      throw apiError(
        400,
        `Hitamo intebe hagati ya 1 na ${MAX_SEATS_PER_BOOKING}.`,
      )
    }

    if (
      tripSeatIds.some((id) => !UUID_PATTERN.test(id || '')) ||
      new Set(tripSeatIds).size !== tripSeatIds.length
    ) {
      throw apiError(400, 'Urutonde rw’intebe ntirwemewe.')
    }

    const userId = req.auth?.userId

    if (!userId) {
      throw apiError(401, 'Ugomba kubanza kwinjira muri konti yawe.')
    }

    connection = await pool.getConnection()
    await connection.beginTransaction()

    // Lock the trip so simultaneous booking requests are serialized.
    const [tripRows] = await connection.execute(
      `
        SELECT
          id,
          route_id,
          agency_id,
          currency,
          status,
          departure_at,
          (departure_at > NOW()) AS departure_is_future
        FROM trips
        WHERE id = ?
        FOR UPDATE
      `,
      [tripId],
    )

    if (tripRows.length === 0) {
      throw apiError(404, 'Urwo rugendo ntirubonetse.')
    }

    const trip = tripRows[0]

    if (trip.status !== 'scheduled' || Number(trip.departure_is_future) !== 1) {
      throw apiError(400, 'Uru rugendo ntirukibashije kwakira booking.')
    }

    // Confirm that both selected stops belong to this trip's route.
    const [stopRows] = await connection.execute(
      `
        SELECT id, route_id, stop_order
        FROM route_stops
        WHERE route_id = ?
          AND id IN (?, ?)
        FOR UPDATE
      `,
      [trip.route_id, boardingRouteStopId, alightingRouteStopId],
    )

    if (stopRows.length !== 2) {
      throw apiError(400, 'Aho uzurira cyangwa aho umanukira ntihari kuri uru rugendo.')
    }

    const boardingStop = stopRows.find(
      (stop) => stop.id === boardingRouteStopId,
    )

    const alightingStop = stopRows.find(
      (stop) => stop.id === alightingRouteStopId,
    )

    if (
      !boardingStop ||
      !alightingStop ||
      Number(boardingStop.stop_order) >= Number(alightingStop.stop_order)
    ) {
      throw apiError(400, 'Aho umanukira hagomba kuza nyuma y’aho uzurira.')
    }

    // Calculate the fare from the saved prices for every adjacent segment.
    const [priceRows] = await connection.execute(
      `
        SELECT
          tsp.price,
          tsp.currency,
          fromStop.stop_order AS from_order
        FROM trip_segment_prices tsp
        INNER JOIN route_stops fromStop
          ON fromStop.id = tsp.from_route_stop_id
        INNER JOIN route_stops toStop
          ON toStop.id = tsp.to_route_stop_id
        WHERE tsp.trip_id = ?
          AND fromStop.route_id = ?
          AND toStop.route_id = ?
          AND fromStop.stop_order >= ?
          AND fromStop.stop_order < ?
          AND toStop.stop_order = fromStop.stop_order + 1
        ORDER BY fromStop.stop_order ASC
      `,
      [
        tripId,
        trip.route_id,
        trip.route_id,
        boardingStop.stop_order,
        alightingStop.stop_order,
      ],
    )

    const expectedSegments =
      Number(alightingStop.stop_order) - Number(boardingStop.stop_order)

    if (priceRows.length !== expectedSegments) {
      throw apiError(400, 'Ibiciro by’uru rugendo ntibiruzura.')
    }

    let fareCents = 0

    for (const priceRow of priceRows) {
      if (priceRow.currency !== trip.currency) {
        throw apiError(400, 'Ifaranga ry’ibiciro by’uru rugendo ntirihuye.')
      }

      fareCents += toCents(priceRow.price)
    }

    if (fareCents <= 0) {
      throw apiError(400, 'Igiciro cy’uru rugendo nticyemewe.')
    }

    // Lock selected seats and verify that they belong to this trip.
    const seatPlaceholders = tripSeatIds.map(() => '?').join(', ')

    const [seatRows] = await connection.execute(
      `
        SELECT
          ts.id AS trip_seat_id,
          ts.status AS trip_seat_status,
          bs.seat_number,
          bs.is_active
        FROM trip_seats ts
        INNER JOIN bus_seats bs
          ON bs.id = ts.bus_seat_id
        WHERE ts.trip_id = ?
          AND ts.id IN (${seatPlaceholders})
        ORDER BY ts.id
        FOR UPDATE
      `,
      [tripId, ...tripSeatIds],
    )

    if (seatRows.length !== tripSeatIds.length) {
      throw apiError(400, 'Hari intebe zitari muri iyi modoka cyangwa uru rugendo.')
    }

    const unavailableSeats = seatRows.filter(
      (seat) =>
        seat.trip_seat_status !== 'available' ||
        Number(seat.is_active) !== 1,
    )

    if (unavailableSeats.length > 0) {
      throw apiError(409, 'Hari intebe wahisemo zitabashije kuboneka.')
    }

    // Reject seats already held or booked on an overlapping route section.
    const [conflictRows] = await connection.execute(
      `
        SELECT DISTINCT
          bookedSeat.trip_seat_id
        FROM booking_seats bookedSeat
        INNER JOIN bookings existingBooking
          ON existingBooking.id = bookedSeat.booking_id
        INNER JOIN route_stops occupiedBoarding
          ON occupiedBoarding.id = existingBooking.boarding_route_stop_id
        INNER JOIN route_stops occupiedAlighting
          ON occupiedAlighting.id = existingBooking.alighting_route_stop_id
        WHERE bookedSeat.trip_seat_id IN (${seatPlaceholders})
          AND (
            (
              existingBooking.status = 'confirmed'
              AND bookedSeat.status = 'booked'
            )
            OR
            (
              existingBooking.status = 'pending'
              AND bookedSeat.status = 'held'
              AND existingBooking.expires_at > NOW()
              AND bookedSeat.hold_expires_at > NOW()
            )
          )
          AND occupiedBoarding.stop_order < ?
          AND occupiedAlighting.stop_order > ?
      `,
      [
        ...tripSeatIds,
        alightingStop.stop_order,
        boardingStop.stop_order,
      ],
    )

    if (conflictRows.length > 0) {
      throw apiError(
        409,
        'Hari intebe imwe cyangwa nyinshi zamaze gufatwa kuri iki gice cy’urugendo.',
      )
    }

    // Create a temporary booking hold.
    const bookingId = randomUUID()
    const bookingReference = createBookingReference()
    const totalAmountCents = fareCents * tripSeatIds.length

    await connection.execute(
      `
        INSERT INTO bookings (
          id,
          booking_reference,
          user_id,
          trip_id,
          boarding_route_stop_id,
          alighting_route_stop_id,
          status,
          total_amount,
          currency,
          expires_at
        )
        VALUES (
          ?, ?, ?, ?, ?, ?,
          'pending',
          ?,
          ?,
          DATE_ADD(NOW(), INTERVAL ${HOLD_MINUTES} MINUTE)
        )
      `,
      [
        bookingId,
        bookingReference,
        userId,
        tripId,
        boardingRouteStopId,
        alightingRouteStopId,
        fromCents(totalAmountCents),
        trip.currency,
      ],
    )

    for (const seatId of tripSeatIds) {
      await connection.execute(
        `
          INSERT INTO booking_seats (
            id,
            booking_id,
            trip_seat_id,
            seat_price,
            status,
            hold_expires_at
          )
          VALUES (
            ?, ?, ?, ?,
            'held',
            DATE_ADD(NOW(), INTERVAL ${HOLD_MINUTES} MINUTE)
          )
        `,
        [
          randomUUID(),
          bookingId,
          seatId,
          fromCents(fareCents),
        ],
      )
    }

    const [expiryRows] = await connection.execute(
      `
        SELECT expires_at
        FROM bookings
        WHERE id = ?
      `,
      [bookingId],
    )

    await connection.commit()

    return res.status(201).json({
      success: true,
      message: 'Booking yako yakozwe. Intebe zafashwe mu gihe cy’iminota 10.',
      data: {
        bookingId,
        bookingReference,
        tripId,
        status: 'pending',
        boarding: {
          routeStopId: boardingStop.id,
          stopOrder: Number(boardingStop.stop_order),
        },
        alighting: {
          routeStopId: alightingStop.id,
          stopOrder: Number(alightingStop.stop_order),
        },
        seats: seatRows.map((seat) => ({
          tripSeatId: seat.trip_seat_id,
          seatNumber: seat.seat_number,
          price: fromCents(fareCents),
        })),
        seatCount: tripSeatIds.length,
        pricePerSeat: fromCents(fareCents),
        totalAmount: fromCents(totalAmountCents),
        currency: trip.currency,
        holdExpiresAt: expiryRows[0].expires_at,
        holdDurationMinutes: HOLD_MINUTES,
      },
    })
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback()
      } catch {
        // Ignore rollback errors.
      }
    }

    console.error('Create booking error:', error)

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.status
          ? error.message
          : 'Habaye ikibazo kuri seriveri mu gukora booking.',
    })
  } finally {
    if (connection) {
      connection.release()
    }
  }
})

export default router
