
import { Router } from 'express'
import { randomBytes, randomUUID } from 'node:crypto'

import pool from '../config/database.js'
import {
  requireAuth,
  requireRole,
} from '../middleware/auth.middleware.js'

const router = Router()

router.use(
  requireAuth,
  requireRole('agency_admin')
)

// ========================================
// HELPERS
// ========================================

function createError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function getAgencyId(req) {
  const agencyId = req.auth?.agencyId

  if (!agencyId) {
    throw createError(
      403,
      'Konti yawe ntabwo ifitanye isano n’ikigo cyemewe.'
    )
  }

  return agencyId
}

function generateTicketNumber() {
  return `GC-${randomBytes(6).toString('hex').toUpperCase()}`
}

// ========================================
// GET AGENCY PAYMENTS
// GET /api/agency/payments
// ========================================

router.get('/', async (req, res, next) => {
  try {
    const agencyId = getAgencyId(req)

    const [payments] = await pool.execute(
      `
        SELECT
          p.id AS payment_id,
          p.id AS id,
          p.booking_id,
          p.agency_id,
          p.agency_payment_method_id,

          p.amount,
          p.currency,
          p.provider_name,
          p.provider_reference,
          p.status,
          p.status AS payment_status,

          p.transaction_details,
          p.created_at AS payment_created_at,

          b.booking_reference,
          b.user_id,
          b.status AS booking_status,

          u.full_name AS passenger_name,

          apm.method_type AS payment_method_type,
          apm.provider_name AS payment_provider_name,
          apm.account_name,
          apm.account_number,
          apm.merchant_code,
          apm.instructions,

          t.id AS trip_id,
          t.departure_at,
          t.arrival_at,

          bus.id AS bus_id,
          bus.bus_name AS bus_name,
          bus.plate_number AS bus_plate_number,
          bus.bus_type AS bus_type

        FROM payments p

        INNER JOIN bookings b
          ON b.id = p.booking_id

        INNER JOIN users u
          ON u.id = b.user_id

        INNER JOIN trips t
          ON t.id = b.trip_id

        INNER JOIN buses bus
          ON bus.id = t.bus_id

        LEFT JOIN agency_payment_methods apm
          ON apm.id = p.agency_payment_method_id
          AND apm.agency_id = p.agency_id

        WHERE
          p.agency_id = ?
          AND p.status = 'processing'

        ORDER BY p.created_at DESC
      `,
      [agencyId]
    )

    return res.json({
      success: true,
      data: {
        payments,
        total: payments.length,
      },
    })
  } catch (error) {
    next(error)
  }
})

// ========================================
// CONFIRM PAYMENT
// PATCH /api/agency/payments/:paymentId/confirm
// ========================================

router.patch(
  '/:paymentId/confirm',
  async (req, res, next) => {
    let connection

    try {
      const agencyId = getAgencyId(req)
      const { paymentId } = req.params

      connection = await pool.getConnection()

      await connection.beginTransaction()

      // 1. Lock payment and booking

      const [paymentRows] = await connection.execute(
        `
          SELECT
            p.id AS payment_id,
            p.agency_id AS payment_agency_id,
            p.status AS payment_status,
            p.provider_reference,
            p.amount,

            b.id AS booking_id,
            b.booking_reference,
            b.user_id,
            b.trip_id,
            b.status AS booking_status,

            b.boarding_route_stop_id,
            b.alighting_route_stop_id,

            t.agency_id AS trip_agency_id,
            t.route_id

          FROM payments p

          INNER JOIN bookings b
            ON b.id = p.booking_id

          INNER JOIN trips t
            ON t.id = b.trip_id

          WHERE p.id = ?

          LIMIT 1
          FOR UPDATE
        `,
        [paymentId]
      )

      if (paymentRows.length === 0) {
        throw createError(
          404,
          'Ubwishyu ntabwo bubonetse.'
        )
      }

      const payment = paymentRows[0]

      // 2. Verify agency ownership

      if (
        String(payment.payment_agency_id) !==
          String(agencyId) ||
        String(payment.trip_agency_id) !==
          String(agencyId)
      ) {
        throw createError(
          403,
          'Ntabwo wemerewe kwemeza ubu bwishyu.'
        )
      }

      // 3. Handle duplicate confirmation

      if (
        payment.payment_status === 'successful' &&
        payment.booking_status === 'confirmed'
      ) {
        const [existingTickets] =
          await connection.execute(
            `
              SELECT
                id,
                ticket_number,
                status

              FROM tickets

              WHERE booking_id = ?
            `,
            [payment.booking_id]
          )

        await connection.commit()

        return res.json({
          success: true,
          message: 'Ubwishyu bwari busanzwe bwemejwe.',
          data: {
            paymentId,
            bookingId: payment.booking_id,
            bookingStatus: 'confirmed',
            paymentStatus: 'successful',
            tickets: existingTickets,
          },
        })
      }

      // 4. Check payment status

      if (payment.payment_status !== 'processing') {
        throw createError(
          400,
          'Ubu bwishyu ntabwo buri mu rwego rwo kwemezwa.'
        )
      }

      if (
        !payment.provider_reference ||
        !String(payment.provider_reference).trim()
      ) {
        throw createError(
          400,
          'Nta transaction reference yatanzwe.'
        )
      }

      // 5. Check booking status

      if (payment.booking_status !== 'pending') {
        throw createError(
          400,
          'Booking ntabwo ikiri mu rwego rwo kwemezwa.'
        )
      }

      // 6. Check boarding and alighting stops

      const [stopRows] = await connection.execute(
        `
          SELECT
            id,
            stop_order

          FROM route_stops

          WHERE
            route_id = ?
            AND id IN (?, ?)
        `,
        [
          payment.route_id,
          payment.boarding_route_stop_id,
          payment.alighting_route_stop_id,
        ]
      )

      if (stopRows.length !== 2) {
        throw createError(
          400,
          'Amakuru y’aho umugenzi azazamukira n’aho azamanukira ntabwo yuzuye.'
        )
      }

      const boardingStop = stopRows.find(
        (stop) =>
          String(stop.id) ===
          String(payment.boarding_route_stop_id)
      )

      const alightingStop = stopRows.find(
        (stop) =>
          String(stop.id) ===
          String(payment.alighting_route_stop_id)
      )

      if (
        !boardingStop ||
        !alightingStop ||
        Number(boardingStop.stop_order) >=
          Number(alightingStop.stop_order)
      ) {
        throw createError(
          400,
          'Aho umugenzi amanukira hagomba kuza nyuma y’aho azamukira.'
        )
      }

      // 7. Lock booking seats

      const [bookingSeats] =
        await connection.execute(
          `
            SELECT
              id,
              booking_id,
              trip_seat_id,
              seat_price,
              status,
              hold_expires_at

            FROM booking_seats

            WHERE booking_id = ?

            FOR UPDATE
          `,
          [payment.booking_id]
        )

      if (bookingSeats.length === 0) {
        throw createError(
          400,
          'Nta ntebe ziri muri booking.'
        )
      }

      const invalidSeats = bookingSeats.filter(
  (seat) => seat.status !== 'held'
)

if (invalidSeats.length > 0) {
  throw createError(
    409,
    'Hari intebe zitakiri mu rwego rwo gufatwa.'
  )
}
      // 8. Check each seat belongs to trip
      // 9. Check overlapping seat conflicts

      for (const seat of bookingSeats) {
        const [tripSeatRows] =
          await connection.execute(
            `
              SELECT
                id,
                trip_id,
                status

              FROM trip_seats

              WHERE
                id = ?
                AND trip_id = ?

              LIMIT 1
              FOR UPDATE
            `,
            [
              seat.trip_seat_id,
              payment.trip_id,
            ]
          )

        if (tripSeatRows.length === 0) {
          throw createError(
            400,
            'Hari intebe itabonetse muri uru rugendo.'
          )
        }

        if (tripSeatRows[0].status !== 'available') {
          throw createError(
            409,
            'Hari intebe yahagaritswe ku rugendo.'
          )
        }

        const [conflicts] =
          await connection.execute(
            `
              SELECT
                other_bs.id

              FROM booking_seats other_bs

              INNER JOIN bookings other_b
                ON other_b.id = other_bs.booking_id

              INNER JOIN trips other_t
                ON other_t.id = other_b.trip_id

              INNER JOIN route_stops other_board
                ON other_board.id =
                   other_b.boarding_route_stop_id

              INNER JOIN route_stops other_alight
                ON other_alight.id =
                   other_b.alighting_route_stop_id

              WHERE
                other_t.id = ?

                AND other_bs.trip_seat_id = ?

                AND other_b.id <> ?

                AND other_b.status IN (
                  'pending',
                  'confirmed'
                )

                AND other_bs.status IN (
                  'held',
                  'booked'
                )

                AND (
                  other_bs.status = 'booked'
                  OR other_bs.hold_expires_at IS NULL
                  OR other_bs.hold_expires_at > NOW()
                )

                AND other_board.stop_order < ?

                AND other_alight.stop_order > ?

              LIMIT 1
              FOR UPDATE
            `,
            [
              payment.trip_id,
              seat.trip_seat_id,
              payment.booking_id,
              alightingStop.stop_order,
              boardingStop.stop_order,
            ]
          )

        if (conflicts.length > 0) {
          throw createError(
            409,
            'Iyi ntebe yamaze gufatirwa n’undi mugenzi ku gice cy’urugendo gihuriraho.'
          )
        }
      }

      // 10. Mark payment successful

      const [paymentUpdate] =
        await connection.execute(
          `
            UPDATE payments

            SET
              status = 'successful',
              paid_at = COALESCE(paid_at, NOW())

            WHERE
              id = ?
              AND agency_id = ?
              AND status = 'processing'
          `,
          [paymentId, agencyId]
        )

      if (paymentUpdate.affectedRows !== 1) {
        throw createError(
          409,
          'Ubwishyu bwahindutse. Ongera ugenzure amakuru yabwo.'
        )
      }

      // 11. Confirm booking

      const [bookingUpdate] =
        await connection.execute(
          `
            UPDATE bookings

            SET status = 'confirmed'

            WHERE
              id = ?
              AND status = 'pending'
          `,
          [payment.booking_id]
        )

      if (bookingUpdate.affectedRows !== 1) {
        throw createError(
          409,
          'Booking ntiyashoboye kwemezwa.'
        )
      }

      // 12. Book seats

      await connection.execute(
        `
          UPDATE booking_seats

          SET
            status = 'booked',
            hold_expires_at = NULL

          WHERE
            booking_id = ?
            AND status = 'held'
        `,
        [payment.booking_id]
      )

      // 13. Generate one ticket per seat

      const issuedTickets = []

      for (const seat of bookingSeats) {
        const [existingTicketRows] =
          await connection.execute(
            `
              SELECT
                id,
                ticket_number,
                status

              FROM tickets

              WHERE booking_seat_id = ?

              LIMIT 1
            `,
            [seat.id]
          )

        if (existingTicketRows.length > 0) {
          issuedTickets.push(existingTicketRows[0])
          continue
        }

        const ticketId = randomUUID()
        const token = randomUUID()
        const ticketNumber = generateTicketNumber()

        const qrCodeData = JSON.stringify({
          type: 'GENDACOM_TICKET',
          ticketId,
          token,
        })

        await connection.execute(
          `
            INSERT INTO tickets (
              id,
              booking_id,
              booking_seat_id,
              ticket_number,
              qr_code_data,
              status,
              issued_at
            )

            VALUES (?, ?, ?, ?, ?, 'valid', NOW())
          `,
          [
            ticketId,
            payment.booking_id,
            seat.id,
            ticketNumber,
            qrCodeData,
          ]
        )

        issuedTickets.push({
          id: ticketId,
          ticket_number: ticketNumber,
          status: 'valid',
        })
      }

      // 14. Commit transaction

      await connection.commit()

      return res.json({
        success: true,
        message: 'Ubwishyu bwemejwe kandi amatike yarakozwe.',
        data: {
          paymentId,
          bookingId: payment.booking_id,
          bookingReference: payment.booking_reference,
          paymentStatus: 'successful',
          bookingStatus: 'confirmed',
          tickets: issuedTickets,
        },
      })
    } catch (error) {
      if (connection) {
        await connection.rollback()
      }

      next(error)
    } finally {
      if (connection) {
        connection.release()
      }
    }
  }
)

// ========================================
// REJECT PAYMENT
// PATCH /api/agency/payments/:paymentId/reject
// ========================================

router.patch(
  '/:paymentId/reject',
  async (req, res, next) => {
    let connection

    try {
      const agencyId = getAgencyId(req)
      const { paymentId } = req.params

      const rejectionReason = String(
        req.body?.rejectionReason || ''
      ).trim()

      if (!rejectionReason) {
        throw createError(
          400,
          'Ugomba kwandika impamvu yo kwanga ubwishyu.'
        )
      }

      if (rejectionReason.length > 500) {
        throw createError(
          400,
          'Impamvu yo kwanga ubwishyu irarenze amagambo yemerewe.'
        )
      }

      connection = await pool.getConnection()

      await connection.beginTransaction()

      // 1. Lock payment and booking

      const [paymentRows] =
        await connection.execute(
          `
            SELECT
              p.id AS payment_id,
              p.agency_id AS payment_agency_id,
              p.status AS payment_status,

              b.id AS booking_id,
              b.booking_reference,
              b.status AS booking_status,

              t.agency_id AS trip_agency_id

            FROM payments p

            INNER JOIN bookings b
              ON b.id = p.booking_id

            INNER JOIN trips t
              ON t.id = b.trip_id

            WHERE p.id = ?

            LIMIT 1
            FOR UPDATE
          `,
          [paymentId]
        )

      if (paymentRows.length === 0) {
        throw createError(
          404,
          'Ubwishyu ntabwo bubonetse.'
        )
      }

      const payment = paymentRows[0]

      // 2. Verify agency ownership

      if (
        String(payment.payment_agency_id) !==
          String(agencyId) ||
        String(payment.trip_agency_id) !==
          String(agencyId)
      ) {
        throw createError(
          403,
          'Ntabwo wemerewe kwanga ubu bwishyu.'
        )
      }

      // 3. Handle duplicate rejection

      if (
        payment.payment_status === 'failed' &&
        payment.booking_status === 'cancelled'
      ) {
        await connection.commit()

        return res.json({
          success: true,
          message: 'Ubu bwishyu bwari busanzwe bwanzwe.',
          data: {
            paymentId,
            bookingId: payment.booking_id,
            paymentStatus: 'failed',
            bookingStatus: 'cancelled',
          },
        })
      }

      // 4. Validate current status

      if (payment.payment_status !== 'processing') {
        throw createError(
          400,
          'Ubu bwishyu ntabwo buri mu rwego rwo kwangwa.'
        )
      }

      if (payment.booking_status !== 'pending') {
        throw createError(
          400,
          'Booking ntabwo ikiri pending.'
        )
      }

      // 5. Mark payment as failed

      const rejectedAt = new Date().toISOString()

      await connection.execute(
        `
          UPDATE payments

          SET
            status = 'failed',

            transaction_details = JSON_SET(
              CASE
                WHEN JSON_VALID(transaction_details)
                  THEN transaction_details
                ELSE '{}'
              END,

              '$.rejectionReason',
              ?,

              '$.rejectedAt',
              ?
            )

          WHERE
            id = ?
            AND agency_id = ?
            AND status = 'processing'
        `,
        [
          rejectionReason,
          rejectedAt,
          paymentId,
          agencyId,
        ]
      )

      // 6. Cancel booking

      await connection.execute(
        `
          UPDATE bookings

          SET status = 'cancelled'

          WHERE
            id = ?
            AND status = 'pending'
        `,
        [payment.booking_id]
      )

      // 7. Release held seats

      await connection.execute(
        `
          UPDATE booking_seats

          SET
            status = 'cancelled',
            hold_expires_at = NULL

          WHERE
            booking_id = ?
            AND status = 'held'
        `,
        [payment.booking_id]
      )

      // 8. Commit transaction

      await connection.commit()

      return res.json({
        success: true,
        message: 'Ubwishyu bwanzwe kandi booking yahagaritswe.',
        data: {
          paymentId,
          bookingId: payment.booking_id,
          bookingReference: payment.booking_reference,
          paymentStatus: 'failed',
          bookingStatus: 'cancelled',
          rejectionReason,
        },
      })
    } catch (error) {
      if (connection) {
        await connection.rollback()
      }

      next(error)
    } finally {
      if (connection) {
        connection.release()
      }
    }
  }
)

export default router
