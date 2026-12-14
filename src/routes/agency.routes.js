
import express from 'express'

import pool from '../config/database.js'

import {
  requireAuth,
  requireRole,
} from '../middleware/auth.middleware.js'

// ==========================================
// ROUTER
// ==========================================

const router = express.Router()

// ==========================================
// AGENCY ADMIN ACCESS CONTROL
// ==========================================

// Only authenticated Agency Admin accounts can
// access the endpoints in this router.

router.use(
  requireAuth,
  requireRole('agency_admin')
)

// ==========================================
// GET AGENCY DASHBOARD
// GET /api/agency/dashboard
// ==========================================

router.get('/dashboard', async (req, res) => {
  try {
    // Get the agency ID from the authenticated session.
    // Never accept agency_id from the frontend request.

    const agencyId = req.auth?.agencyId

    if (!agencyId) {
      return res.status(403).json({
        success: false,
        message: 'Nta kigo ubarizwamo cyabonetse.',
      })
    }

    // ======================================
    // AGENCY INFORMATION
    // ======================================

    const [agencyRows] = await pool.execute(
      `
        SELECT
          id,
          name,
          status
        FROM agencies
        WHERE id = ?
          AND status = 'approved'
        LIMIT 1
      `,
      [agencyId]
    )

    if (agencyRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ikigo cyawe nticyabonetse cyangwa nticyemewe.',
      })
    }

    const agency = agencyRows[0]

    // ======================================
    // BUS STATISTICS
    // ======================================

    const [busRows] = await pool.execute(
      `
        SELECT
          COUNT(*) AS total,
          COALESCE(
            SUM(status = 'active'),
            0
          ) AS active
        FROM buses
        WHERE agency_id = ?
      `,
      [agencyId]
    )

    // ======================================
    // TRIP STATISTICS
    // ======================================

    const [tripRows] = await pool.execute(
      `
        SELECT
          COUNT(*) AS total,

          COALESCE(
            SUM(
              departure_at >= NOW()
              AND status IN ('scheduled', 'boarding')
            ),
            0
          ) AS upcoming

        FROM trips
        WHERE agency_id = ?
      `,
      [agencyId]
    )

    // ======================================
    // BOOKING STATISTICS
    // ======================================

    const [bookingRows] = await pool.execute(
      `
        SELECT
          COUNT(*) AS total,

          COALESCE(
            SUM(b.status = 'confirmed'),
            0
          ) AS confirmed,

          COALESCE(
            SUM(b.status = 'pending'),
            0
          ) AS pending

        FROM bookings b

        INNER JOIN trips t
          ON t.id = b.trip_id

        WHERE t.agency_id = ?
      `,
      [agencyId]
    )

    // ======================================
    // PASSENGER STATISTICS
    // ======================================

    const [passengerRows] = await pool.execute(
      `
        SELECT
          COUNT(DISTINCT b.user_id) AS total

        FROM bookings b

        INNER JOIN trips t
          ON t.id = b.trip_id

        WHERE t.agency_id = ?
      `,
      [agencyId]
    )

    // ======================================
    // PAYMENT STATISTICS
    // ======================================

    const [paymentRows] = await pool.execute(
      `
        SELECT

          COUNT(
            CASE
              WHEN status = 'successful' THEN 1
            END
          ) AS successful_count,

          COALESCE(
            SUM(
              CASE
                WHEN status = 'successful'
                THEN amount
                ELSE 0
              END
            ),
            0
          ) AS successful_amount

        FROM payments
        WHERE agency_id = ?
      `,
      [agencyId]
    )

    // ======================================
    // AVAILABLE SEATS
    // ======================================

    const [seatRows] = await pool.execute(
      `
        SELECT
          COUNT(DISTINCT ts.id) AS available_seats

        FROM trip_seats ts

        INNER JOIN trips t
          ON t.id = ts.trip_id

        LEFT JOIN booking_seats bs
          ON bs.trip_seat_id = ts.id
          AND (
            bs.status = 'booked'
            OR (
              bs.status = 'held'
              AND (
                bs.hold_expires_at IS NULL
                OR bs.hold_expires_at > NOW()
              )
            )
          )

        WHERE t.agency_id = ?
          AND ts.status = 'available'
          AND t.departure_at >= NOW()
          AND t.status IN ('scheduled', 'boarding')
          AND bs.id IS NULL
      `,
      [agencyId]
    )

    // ======================================
    // RECENT TRIPS
    // ======================================

    const [recentTrips] = await pool.execute(
      `
        SELECT
          t.id,
          t.departure_at,
          t.status,

          origin.name AS origin_name,

          destination.name AS destination_name,

          bus.plate_number AS bus_number

        FROM trips t

        INNER JOIN routes r
          ON r.id = t.route_id

        LEFT JOIN stations origin
          ON origin.id = r.origin_station_id

        LEFT JOIN stations destination
          ON destination.id = r.destination_station_id

        LEFT JOIN buses bus
          ON bus.id = t.bus_id

        WHERE t.agency_id = ?

        ORDER BY t.created_at DESC

        LIMIT 8
      `,
      [agencyId]
    )

    // ======================================
    // RECENT BOOKINGS
    // ======================================

    const [recentBookings] = await pool.execute(
      `
        SELECT
          b.id,

          b.booking_reference AS reference,

          b.total_amount AS amount,

          b.status,

          b.created_at,

          u.full_name AS passenger_name

        FROM bookings b

        INNER JOIN trips t
          ON t.id = b.trip_id

        INNER JOIN users u
          ON u.id = b.user_id

        WHERE t.agency_id = ?

        ORDER BY b.created_at DESC

        LIMIT 8
      `,
      [agencyId]
    )

    // ======================================
    // RESPONSE
    // ======================================

    const statistics = {
      buses: {
        total: Number(busRows[0].total || 0),
        active: Number(busRows[0].active || 0),
      },

      trips: {
        total: Number(tripRows[0].total || 0),
        upcoming: Number(tripRows[0].upcoming || 0),
      },

      bookings: {
        total: Number(bookingRows[0].total || 0),
        confirmed: Number(bookingRows[0].confirmed || 0),
        pending: Number(bookingRows[0].pending || 0),
      },

      passengers: {
        total: Number(passengerRows[0].total || 0),
      },

      payments: {
        successful_count: Number(
          paymentRows[0].successful_count || 0
        ),

        successful_amount: Number(
          paymentRows[0].successful_amount || 0
        ),
      },

      available_seats: Number(
        seatRows[0].available_seats || 0
      ),
    }

    return res.status(200).json({
      success: true,

      data: {
        agency,
        statistics,
        recent_trips: recentTrips,
        recent_bookings: recentBookings,
      },
    })

  } catch (error) {
    console.error(
      'Agency dashboard error:',
      error
    )

    return res.status(500).json({
      success: false,
      message: 'Ntibyashobotse kubona amakuru ya dashboard.',
    })
  }
})

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router
