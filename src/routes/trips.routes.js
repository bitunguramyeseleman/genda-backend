
import { Router } from 'express'
import pool from '../config/database.js'

const router = Router()

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// ========================================
// HELPERS
// ========================================

function isValidDate(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false
  }

  const parsed = new Date(`${value}T00:00:00.000Z`)

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  )
}

// ========================================
// GET /api/trips/search
// Passenger trip search
// Supports intermediate stations.
// ========================================

router.get('/search', async (req, res, next) => {
  try {
    const {
      originStationId,
      destinationStationId,
      date,
    } = req.query

    // Validate station IDs.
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

    // Validate date.
    if (date !== undefined && !isValidDate(date)) {
      return res.status(400).json({
        success: false,
        message: 'Itariki wahisemo ntabwo yemewe.',
      })
    }

    // ==================================
    // SEARCH CONDITIONS
    // ==================================

    const conditions = [
      'boarding.stop_order < alighting.stop_order',
      "a.status = 'approved'",
      "r.status = 'active'",
      "b.status = 'active'",
      "t.status IN ('scheduled', 'boarding')",
      't.departure_at >= NOW()',

      // Every segment must have a saved price.
      `
        (
          SELECT COUNT(*)
          FROM trip_segment_prices sp

          INNER JOIN route_stops segmentFrom
            ON segmentFrom.id = sp.from_route_stop_id

          INNER JOIN route_stops segmentTo
            ON segmentTo.id = sp.to_route_stop_id

          WHERE sp.trip_id = t.id
            AND segmentFrom.route_id = r.id
            AND segmentTo.route_id = r.id
            AND segmentFrom.stop_order >= boarding.stop_order
            AND segmentTo.stop_order <= alighting.stop_order
            AND segmentTo.stop_order =
                segmentFrom.stop_order + 1
        ) = (
          alighting.stop_order - boarding.stop_order
        )
      `,
    ]

    const params = [
      originStationId,
      destinationStationId,
    ]

    if (date !== undefined) {
      conditions.push('DATE(t.departure_at) = ?')
      params.push(date)
    }

    // ==================================
    // SEARCH SQL
    // ==================================

    const sql = `
      SELECT
        t.id AS trip_id,

        a.id AS agency_id,
        a.name AS agency_name,

        r.id AS route_id,
        r.name AS route_name,

        boarding.id AS boarding_route_stop_id,
        boarding.stop_order AS boarding_stop_order,

        origin.id AS origin_station_id,
        origin.name AS origin_station_name,
        origin.city AS origin_city,

        alighting.id AS alighting_route_stop_id,
        alighting.stop_order AS alighting_stop_order,

        destination.id AS destination_station_id,
        destination.name AS destination_station_name,
        destination.city AS destination_city,

        b.id AS bus_id,
        b.plate_number,
        b.bus_name,
        b.bus_type,

        t.departure_at,
        t.arrival_at,

        t.base_price,
        t.currency,

        t.status AS trip_status,

        (
          SELECT SUM(sp.price)

          FROM trip_segment_prices sp

          INNER JOIN route_stops segmentFrom
            ON segmentFrom.id = sp.from_route_stop_id

          INNER JOIN route_stops segmentTo
            ON segmentTo.id = sp.to_route_stop_id

          WHERE sp.trip_id = t.id
            AND segmentFrom.route_id = r.id
            AND segmentTo.route_id = r.id
            AND segmentFrom.stop_order >= boarding.stop_order
            AND segmentTo.stop_order <= alighting.stop_order
            AND segmentTo.stop_order =
                segmentFrom.stop_order + 1
        ) AS fare,

        (
          SELECT COUNT(*)

          FROM trip_seats ts

          INNER JOIN bus_seats seatDefinition
            ON seatDefinition.id = ts.bus_seat_id
            AND seatDefinition.is_active = 1

          WHERE ts.trip_id = t.id
        ) AS total_seats,

        (
          SELECT COUNT(*)

          FROM trip_seats ts

          INNER JOIN bus_seats seatDefinition
            ON seatDefinition.id = ts.bus_seat_id
            AND seatDefinition.is_active = 1

          WHERE ts.trip_id = t.id
            AND ts.status = 'available'

            AND NOT EXISTS (
              SELECT 1

              FROM booking_seats bookedSeat

              INNER JOIN bookings bk
                ON bk.id = bookedSeat.booking_id

              INNER JOIN route_stops occupiedBoarding
                ON occupiedBoarding.id =
                   bk.boarding_route_stop_id
                AND occupiedBoarding.route_id = r.id

              INNER JOIN route_stops occupiedAlighting
                ON occupiedAlighting.id =
                   bk.alighting_route_stop_id
                AND occupiedAlighting.route_id = r.id

              WHERE bookedSeat.trip_seat_id = ts.id
                AND bk.trip_id = t.id

                AND occupiedBoarding.stop_order <
                    occupiedAlighting.stop_order

                AND occupiedBoarding.stop_order <
                    alighting.stop_order

                AND occupiedAlighting.stop_order >
                    boarding.stop_order

                AND (
                  (
                    bk.status = 'confirmed'
                    AND bookedSeat.status IN (
                      'held',
                      'booked'
                    )
                  )

                  OR

                  (
                    bk.status = 'pending'
                    AND bookedSeat.status = 'held'
                    AND COALESCE(
                      bookedSeat.hold_expires_at,
                      bk.expires_at
                    ) > NOW()
                  )
                )
            )
        ) AS available_seats

      FROM trips t

      INNER JOIN routes r
        ON r.id = t.route_id
        AND r.agency_id = t.agency_id

      INNER JOIN agencies a
        ON a.id = t.agency_id

      INNER JOIN buses b
        ON b.id = t.bus_id
        AND b.agency_id = t.agency_id

      INNER JOIN route_stops boarding
        ON boarding.route_id = r.id
        AND boarding.station_id = ?

      INNER JOIN route_stops alighting
        ON alighting.route_id = r.id
        AND alighting.station_id = ?

      INNER JOIN stations origin
        ON origin.id = boarding.station_id
        AND origin.is_active = 1

      INNER JOIN stations destination
        ON destination.id = alighting.station_id
        AND destination.is_active = 1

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
    console.error('Passenger trip search error:', error)
    next(error)
  }
})

// ========================================
// GET /api/trips/:tripId/seats
// Passenger seat selection
// ========================================

router.get('/:tripId/seats', async (req, res, next) => {
  try {
    const { tripId } = req.params

    const {
      boardingRouteStopId,
      alightingRouteStopId,
    } = req.query

    // ==================================
    // VALIDATE IDS
    // ==================================

    if (!UUID_PATTERN.test(tripId)) {
      return res.status(400).json({
        success: false,
        message: 'Trip ID ntabwo yemewe.',
      })
    }

    if (
      typeof boardingRouteStopId !== 'string' ||
      !UUID_PATTERN.test(boardingRouteStopId) ||
      typeof alightingRouteStopId !== 'string' ||
      !UUID_PATTERN.test(alightingRouteStopId)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Hitamo aho uzamukira n’aho uzamanukira.',
      })
    }

    if (boardingRouteStopId === alightingRouteStopId) {
      return res.status(400).json({
        success: false,
        message: 'Aho uzamukira n’aho uzamanukira ntibigomba kuba hamwe.',
      })
    }

    // ==================================
    // GET TRIP
    // ==================================

    const [tripRows] = await pool.execute(
      `
        SELECT
          t.id,
          t.route_id,
          t.agency_id,
          t.bus_id,

          t.departure_at,
          t.arrival_at,

          t.status,
          t.currency,

          b.bus_name,
          b.plate_number,
          b.status AS bus_status,

          r.status AS route_status,

          a.status AS agency_status,

          (t.departure_at > NOW()) AS departure_is_future

        FROM trips t

        INNER JOIN buses b
          ON b.id = t.bus_id
          AND b.agency_id = t.agency_id

        INNER JOIN routes r
          ON r.id = t.route_id
          AND r.agency_id = t.agency_id

        INNER JOIN agencies a
          ON a.id = t.agency_id

        WHERE t.id = ?

        LIMIT 1
      `,
      [tripId]
    )

    if (tripRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Urugendo ntiwabonetse.',
      })
    }

    const trip = tripRows[0]

    if (trip.agency_status !== 'approved') {
      return res.status(409).json({
        success: false,
        message: 'Ikigo gitegura uru rugendo ntabwo kiri active.',
      })
    }

    if (trip.route_status !== 'active') {
      return res.status(409).json({
        success: false,
        message: 'Route y’uru rugendo ntabwo ikora.',
      })
    }

    if (trip.bus_status !== 'active') {
      return res.status(409).json({
        success: false,
        message: 'Imodoka y’uru rugendo ntabwo ikora.',
      })
    }

    if (!['scheduled', 'boarding'].includes(trip.status)) {
      return res.status(409).json({
        success: false,
        message: 'Iyi trip ntabwo ikiboneka mu ngendo zo gufata booking.',
      })
    }

    if (!Number(trip.departure_is_future)) {
      return res.status(409).json({
        success: false,
        message: 'Igihe cyo guhaguruka cyararangiye.',
      })
    }

    // ==================================
    // GET BOARDING AND ALIGHTING STOPS
    // ==================================

    const [stopRows] = await pool.execute(
      `
        SELECT
          rs.id,
          rs.station_id,
          rs.stop_order,

          s.name AS station_name,
          s.city

        FROM route_stops rs

        INNER JOIN stations s
          ON s.id = rs.station_id
          AND s.is_active = 1

        WHERE rs.route_id = ?
          AND (
            rs.id = ?
            OR rs.id = ?
          )
      `,
      [
        trip.route_id,
        boardingRouteStopId,
        alightingRouteStopId,
      ]
    )

    if (stopRows.length !== 2) {
      return res.status(400).json({
        success: false,
        message: 'Amagaraje wahisemo ntabwo ari aya route y’uru rugendo cyangwa ntakora.',
      })
    }

    const boardingStop = stopRows.find(
      (stop) => stop.id === boardingRouteStopId
    )

    const alightingStop = stopRows.find(
      (stop) => stop.id === alightingRouteStopId
    )

    if (
      !boardingStop ||
      !alightingStop ||
      Number(boardingStop.stop_order) >=
        Number(alightingStop.stop_order)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Aho umanukira hagomba kuza nyuma y’aho uzamukira.',
      })
    }

    // ==================================
    // CALCULATE SECTION FARE
    // ==================================

    const [fareRows] = await pool.execute(
      `
        SELECT
          COUNT(*) AS total_segments,
          COUNT(DISTINCT sp.currency) AS currency_count,
          SUM(sp.price) AS fare,
          MIN(sp.currency) AS currency

        FROM trip_segment_prices sp

        INNER JOIN route_stops segmentFrom
          ON segmentFrom.id = sp.from_route_stop_id

        INNER JOIN route_stops segmentTo
          ON segmentTo.id = sp.to_route_stop_id

        WHERE sp.trip_id = ?
          AND segmentFrom.route_id = ?
          AND segmentTo.route_id = ?
          AND segmentFrom.stop_order >= ?
          AND segmentTo.stop_order <= ?
          AND segmentTo.stop_order =
              segmentFrom.stop_order + 1
      `,
      [
        tripId,
        trip.route_id,
        trip.route_id,
        boardingStop.stop_order,
        alightingStop.stop_order,
      ]
    )

    const expectedSegments =
      Number(alightingStop.stop_order) -
      Number(boardingStop.stop_order)

    const fareInfo = fareRows[0]

    if (
      Number(fareInfo.total_segments) !== expectedSegments ||
      fareInfo.fare === null ||
      Number(fareInfo.currency_count) !== 1
    ) {
      return res.status(409).json({
        success: false,
        message: 'Ibiciro by’uru rugendo ntabwo byuzuye cyangwa ntibihuye.',
      })
    }

    // ==================================
    // GET SEATS
    // CHECK OVERLAPPING BOOKINGS
    // ==================================

    const [seats] = await pool.execute(
      `
        SELECT
          ts.id AS trip_seat_id,

          bs.id AS bus_seat_id,

          bs.seat_number,
          bs.seat_type,
          bs.seat_row,
          bs.seat_column,

          ts.status AS trip_seat_status,

          CASE

            WHEN ts.status = 'blocked'
              OR bs.is_active = 0
              THEN 'blocked'

            WHEN EXISTS (
              SELECT 1

              FROM booking_seats bookedSeat

              INNER JOIN bookings bk
                ON bk.id = bookedSeat.booking_id

              INNER JOIN route_stops occupiedBoarding
                ON occupiedBoarding.id =
                   bk.boarding_route_stop_id
                AND occupiedBoarding.route_id = trip.route_id

              INNER JOIN route_stops occupiedAlighting
                ON occupiedAlighting.id =
                   bk.alighting_route_stop_id
                AND occupiedAlighting.route_id = trip.route_id

              WHERE bookedSeat.trip_seat_id = ts.id

                AND bk.trip_id = trip.id

                AND occupiedBoarding.stop_order <
                    occupiedAlighting.stop_order

                AND occupiedBoarding.stop_order <
                    ?

                AND occupiedAlighting.stop_order >
                    ?

                AND (
                  (
                    bk.status = 'confirmed'
                    AND bookedSeat.status IN (
                      'held',
                      'booked'
                    )
                  )

                  OR

                  (
                    bk.status = 'pending'
                    AND bookedSeat.status = 'held'
                    AND COALESCE(
                      bookedSeat.hold_expires_at,
                      bk.expires_at
                    ) > NOW()
                  )
                )
            )
              THEN 'occupied'

            ELSE 'available'

          END AS availability_status

        FROM trip_seats ts

        INNER JOIN trips trip
          ON trip.id = ts.trip_id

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
      [
        alightingStop.stop_order,
        boardingStop.stop_order,
        tripId,
      ]
    )

    // ==================================
    // CALCULATE SEAT SUMMARY
    // ==================================

    const normalizedSeats = seats.map((seat) => ({
      ...seat,

      is_available:
        seat.availability_status === 'available' ? 1 : 0,
    }))

    const availableSeats = normalizedSeats.filter(
      (seat) => seat.availability_status === 'available'
    ).length

    const occupiedSeats = normalizedSeats.filter(
      (seat) => seat.availability_status === 'occupied'
    ).length

    const blockedSeats = normalizedSeats.filter(
      (seat) => seat.availability_status === 'blocked'
    ).length

    // ==================================
    // RESPONSE
    // ==================================

    return res.json({
      success: true,

      data: {
        tripId: trip.id,

        busName: trip.bus_name,
        plateNumber: trip.plate_number,

        departureAt: trip.departure_at,
        arrivalAt: trip.arrival_at,

        boarding: {
          routeStopId: boardingStop.id,
          stationName: boardingStop.station_name,
          city: boardingStop.city,
          stopOrder: boardingStop.stop_order,
        },

        alighting: {
          routeStopId: alightingStop.id,
          stationName: alightingStop.station_name,
          city: alightingStop.city,
          stopOrder: alightingStop.stop_order,
        },

        fare: fareInfo.fare,
        currency: fareInfo.currency,

        seatSummary: {
          total: normalizedSeats.length,
          available: availableSeats,
          occupied: occupiedSeats,
          blocked: blockedSeats,
        },

        seats: normalizedSeats,
      },
    })

  } catch (error) {
    console.error('Get trip seats error:', error)
    next(error)
  }
})

export default router
