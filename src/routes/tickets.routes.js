
import { Router } from 'express'

import pool from '../config/database.js'

import {
  requireAuth,
  requireRole,
} from '../middleware/auth.middleware.js'

const router = Router()

router.use(
  requireAuth,
  requireRole('passenger')
)

// ========================================
// GET PASSENGER BOOKING TICKETS
// GET /api/tickets/booking/:bookingId
// ========================================

router.get(
  '/booking/:bookingId',
  async (req, res, next) => {
    try {
      const { bookingId } = req.params
      const userId = req.auth.userId

      // ==================================
      // 1. VERIFY BOOKING OWNERSHIP
      // ==================================

      const [bookingRows] = await pool.execute(
        `
          SELECT
            b.id,
            b.booking_reference,
            b.status AS booking_status,

            (
              SELECT p.status
              FROM payments p
              WHERE p.booking_id = b.id
              ORDER BY p.created_at DESC
              LIMIT 1
            ) AS payment_status

          FROM bookings b

          WHERE
            b.id = ?
            AND b.user_id = ?

          LIMIT 1
        `,
        [bookingId, userId]
      )

      if (bookingRows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Booking ntabwo yabonetse.',
        })
      }

      const booking = bookingRows[0]

      // ==================================
      // 2. CHECK PAYMENT CONFIRMATION
      // ==================================

      if (
        booking.payment_status !== 'successful' ||
        booking.booking_status !== 'confirmed'
      ) {
        return res.json({
          success: true,
          message: 'Ubwishyu buracyategereje kwemezwa.',
          data: {
            bookingId: booking.id,
            bookingReference: booking.booking_reference,
            bookingStatus: booking.booking_status,
            paymentStatus: booking.payment_status,
            tickets: [],
          },
        })
      }

      // ==================================
      // 3. GET FULL TICKET INFORMATION
      // ==================================

      const [tickets] = await pool.execute(
        `
          SELECT
            tk.id AS ticket_id,
            tk.ticket_number,
            tk.qr_code_data,
            tk.status AS ticket_status,
            tk.issued_at,

            b.booking_reference,

            u.full_name AS passenger_name,

            bs.id AS booking_seat_id,
            bs.seat_price,

            vehicle_seat.seat_number,
            vehicle_seat.seat_type,

            t.id AS trip_id,
            t.departure_at,
            t.arrival_at,
            t.currency,

            bus.bus_name,
            bus.plate_number,
            bus.bus_type,

            CONCAT_WS(
              ' - ',
              boarding_station.name,
              boarding_station.city
            ) AS boarding_station_name,

            CONCAT_WS(
              ' - ',
              alighting_station.name,
              alighting_station.city
            ) AS alighting_station_name

          FROM tickets tk

          INNER JOIN booking_seats bs
            ON bs.id = tk.booking_seat_id

          INNER JOIN bookings b
            ON b.id = tk.booking_id

          INNER JOIN users u
            ON u.id = b.user_id

          INNER JOIN trips t
            ON t.id = b.trip_id

          INNER JOIN buses bus
            ON bus.id = t.bus_id

          INNER JOIN trip_seats ts
            ON ts.id = bs.trip_seat_id
            AND ts.trip_id = t.id

          INNER JOIN bus_seats vehicle_seat
            ON vehicle_seat.id = ts.bus_seat_id
            AND vehicle_seat.bus_id = bus.id

          INNER JOIN route_stops boarding_stop
            ON boarding_stop.id = b.boarding_route_stop_id
            AND boarding_stop.route_id = t.route_id

          INNER JOIN stations boarding_station
            ON boarding_station.id = boarding_stop.station_id

          INNER JOIN route_stops alighting_stop
            ON alighting_stop.id = b.alighting_route_stop_id
            AND alighting_stop.route_id = t.route_id

          INNER JOIN stations alighting_station
            ON alighting_station.id = alighting_stop.station_id

          WHERE
            tk.booking_id = ?
            AND b.user_id = ?

          ORDER BY
            vehicle_seat.seat_row ASC,
            vehicle_seat.seat_column ASC
        `,
        [bookingId, userId]
      )

      // ==================================
      // 4. RETURN TICKETS
      // ==================================

      return res.json({
        success: true,

        message: tickets.length
          ? 'Amatike yabonetse.'
          : 'Ubwishyu bwemejwe. Amatike arategurwa.',

        data: {
          bookingId: booking.id,
          bookingReference: booking.booking_reference,

          bookingStatus: booking.booking_status,
          paymentStatus: booking.payment_status,

          tickets,
        },
      })
    } catch (error) {
      next(error)
    }
  }
)

export default router
