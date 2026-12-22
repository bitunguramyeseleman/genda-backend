
import { Router } from 'express'
import { randomUUID } from 'node:crypto'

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

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function apiError(status, message, code = null) {
  const error = new Error(message)
  error.status = status

  if (code) {
    error.extra = { code }
  }

  return error
}

function paymentMethodResponse(method) {
  return {
    id: method.id,
    methodType: method.method_type,
    providerName: method.provider_name,
    accountName: method.account_name,
    accountNumber: method.account_number,
    merchantCode: method.merchant_code,
    instructions: method.instructions,
  }
}

// ==========================================
// GET /api/payments/bookings/:bookingId/methods
// Get active payment methods for a booking
// ==========================================

router.get(
  '/bookings/:bookingId/methods',
  async (req, res, next) => {
    try {
      const { bookingId } = req.params

      if (!UUID_PATTERN.test(bookingId)) {
        throw apiError(400, 'Booking ID ntabwo yemewe.')
      }

      const [bookingRows] = await pool.execute(
        `
          SELECT
            b.id,
            b.booking_reference,
            b.total_amount,
            b.currency,
            b.status,
            b.expires_at,

            t.agency_id,
            t.departure_at,
            t.arrival_at,

            a.name AS agency_name,

            boardingStation.name AS boarding_station,
            alightingStation.name AS alighting_station,

            (
              b.expires_at > NOW()
            ) AS hold_is_active

          FROM bookings b

          INNER JOIN trips t
            ON t.id = b.trip_id

          INNER JOIN agencies a
            ON a.id = t.agency_id

          INNER JOIN route_stops boardingStop
            ON boardingStop.id = b.boarding_route_stop_id

          INNER JOIN stations boardingStation
            ON boardingStation.id = boardingStop.station_id

          INNER JOIN route_stops alightingStop
            ON alightingStop.id = b.alighting_route_stop_id

          INNER JOIN stations alightingStation
            ON alightingStation.id = alightingStop.station_id

          WHERE b.id = ?
            AND b.user_id = ?

          LIMIT 1
        `,
        [bookingId, req.auth.userId]
      )

      if (bookingRows.length === 0) {
        throw apiError(404, 'Booking ntiyabonetse.')
      }

      const booking = bookingRows[0]

      if (
        booking.status !== 'pending' ||
        Number(booking.hold_is_active) !== 1
      ) {
        throw apiError(
          409,
          'Igihe cyo gufata intebe cyarangiye cyangwa booking yamaze guhinduka.'
        )
      }

      const [methodRows] = await pool.execute(
        `
          SELECT
            id,
            method_type,
            provider_name,
            account_name,
            account_number,
            merchant_code,
            instructions

          FROM agency_payment_methods

          WHERE agency_id = ?
            AND is_active = 1

          ORDER BY method_type ASC, provider_name ASC
        `,
        [booking.agency_id]
      )

      return res.json({
        success: true,

        data: {
          booking: {
            id: booking.id,
            reference: booking.booking_reference,
            amount: booking.total_amount,
            currency: booking.currency,
            status: booking.status,
            expiresAt: booking.expires_at,
            agencyName: booking.agency_name,
            boardingStation: booking.boarding_station,
            alightingStation: booking.alighting_station,
            departureAt: booking.departure_at,
            arrivalAt: booking.arrival_at,
          },

          paymentMethods: methodRows.map(
            paymentMethodResponse
          ),
        },
      })

    } catch (error) {
      next(error)
    }
  }
)

// ==========================================
// POST /api/payments
// Create a pending payment
// ==========================================

router.post('/', async (req, res, next) => {
  let connection
  let transactionStarted = false

  try {
    const { bookingId, paymentMethodId } = req.body || {}

    if (
      !UUID_PATTERN.test(bookingId || '') ||
      !UUID_PATTERN.test(paymentMethodId || '')
    ) {
      throw apiError(
        400,
        'Booking ID cyangwa payment method ntabwo byemewe.'
      )
    }

    connection = await pool.getConnection()

    await connection.beginTransaction()
    transactionStarted = true

    // Lock the booking to avoid simultaneous payment creation.
    const [bookingRows] = await connection.execute(
      `
        SELECT
          b.id,
          b.booking_reference,
          b.user_id,
          b.status,
          b.total_amount,
          b.currency,
          b.expires_at,

          t.agency_id,

          (
            b.expires_at > NOW()
          ) AS hold_is_active

        FROM bookings b

        INNER JOIN trips t
          ON t.id = b.trip_id

        WHERE b.id = ?
          AND b.user_id = ?

        LIMIT 1
        FOR UPDATE
      `,
      [bookingId, req.auth.userId]
    )

    if (bookingRows.length === 0) {
      throw apiError(404, 'Booking ntiyabonetse.')
    }

    const booking = bookingRows[0]

    if (
      booking.status !== 'pending' ||
      Number(booking.hold_is_active) !== 1
    ) {
      throw apiError(
        409,
        'Booking ntikiri active cyangwa igihe cyo gufata intebe cyarangiye.'
      )
    }

    // Confirm the selected method belongs to this booking's agency.
    const [methodRows] = await connection.execute(
      `
        SELECT
          id,
          agency_id,
          method_type,
          provider_name,
          account_name,
          account_number,
          merchant_code,
          instructions

        FROM agency_payment_methods

        WHERE id = ?
          AND agency_id = ?
          AND is_active = 1

        LIMIT 1
        FOR UPDATE
      `,
      [
        paymentMethodId,
        booking.agency_id,
      ]
    )

    if (methodRows.length === 0) {
      throw apiError(
        404,
        'Uburyo bwo kwishyura wahisemo ntibukiboneka.'
      )
    }

    const method = methodRows[0]

    // A booking cannot be paid twice.
    const [successfulRows] = await connection.execute(
      `
        SELECT id
        FROM payments
        WHERE booking_id = ?
          AND status = 'successful'
        LIMIT 1
        FOR UPDATE
      `,
      [bookingId]
    )

    if (successfulRows.length > 0) {
      throw apiError(
        409,
        'Iyi booking yamaze kwishyurwa.',
        'BOOKING_ALREADY_PAID'
      )
    }

    // Do not create duplicate active payment attempts.
    const [existingRows] = await connection.execute(
      `
        SELECT
          id,
          agency_payment_method_id,
          status

        FROM payments

        WHERE booking_id = ?
          AND status IN ('pending', 'processing')

        ORDER BY created_at DESC

        LIMIT 1
        FOR UPDATE
      `,
      [bookingId]
    )

    if (existingRows.length > 0) {
      const existing = existingRows[0]

      if (
        existing.agency_payment_method_id !== paymentMethodId
      ) {
        throw apiError(
          409,
          'Hari payment yatangiye kuri iyi booking. Komeza ukoreshe iyo payment cyangwa utegereze ko isuzumwa.',
          'PAYMENT_ALREADY_INITIATED'
        )
      }

      await connection.commit()
      transactionStarted = false

      return res.status(200).json({
        success: true,
        message: 'Payment request yawe isanzwe ihari.',

        data: {
          paymentId: existing.id,
          bookingId: booking.id,
          bookingReference: booking.booking_reference,
          amount: booking.total_amount,
          currency: booking.currency,
          status: existing.status,
          paymentMethod: paymentMethodResponse(method),
        },
      })
    }

    const paymentId = randomUUID()

    const providerName =
      method.provider_name || method.method_type

    const transactionDetails = JSON.stringify({
      methodType: method.method_type,
      providerName,
      createdFrom: 'passenger_checkout',
    })

    await connection.execute(
      `
        INSERT INTO payments (
          id,
          booking_id,
          agency_id,
          agency_payment_method_id,
          amount,
          currency,
          provider_name,
          status,
          transaction_details
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
      `,
      [
        paymentId,
        booking.id,
        booking.agency_id,
        method.id,
        booking.total_amount,
        booking.currency,
        providerName,
        transactionDetails,
      ]
    )

    await connection.commit()
    transactionStarted = false

    return res.status(201).json({
      success: true,
      message: 'Payment request yakozwe. Kurikiza amabwiriza yo kwishyura.',

      data: {
        paymentId,
        bookingId: booking.id,
        bookingReference: booking.booking_reference,
        amount: booking.total_amount,
        currency: booking.currency,
        status: 'pending',
        paymentMethod: paymentMethodResponse(method),
      },
    })

  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback()
      } catch (rollbackError) {
        console.error('Payment rollback error:', rollbackError)
      }
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Payment request isanzwe yarakozwe.',
      })
    }

    next(error)

  } finally {
    if (connection) {
      connection.release()
    }
  }
})

// ==========================================
// POST /api/payments/:paymentId/reference
// Submit a transaction reference for checking
// Does NOT confirm payment.
// ==========================================

router.post(
  '/:paymentId/reference',
  async (req, res, next) => {
    let connection
    let transactionStarted = false

    try {
      const { paymentId } = req.params

      const transactionReference =
        typeof req.body?.transactionReference === 'string'
          ? req.body.transactionReference.trim()
          : ''

      if (!UUID_PATTERN.test(paymentId)) {
        throw apiError(400, 'Payment ID ntabwo yemewe.')
      }

      if (
        transactionReference.length < 4 ||
        transactionReference.length > 100 ||
        !/^[A-Za-z0-9._/-]+$/.test(transactionReference)
      ) {
        throw apiError(
          400,
          'Transaction reference ntabwo yemewe.'
        )
      }

      connection = await pool.getConnection()

      await connection.beginTransaction()
      transactionStarted = true

      const [paymentRows] = await connection.execute(
        `
          SELECT
            p.id,
            p.booking_id,
            p.status,
            p.provider_reference,
            p.transaction_details,

            b.user_id,
            b.status AS booking_status,
            b.expires_at,

            apm.method_type

          FROM payments p

          INNER JOIN bookings b
            ON b.id = p.booking_id

          LEFT JOIN agency_payment_methods apm
            ON apm.id = p.agency_payment_method_id

          WHERE p.id = ?
            AND b.user_id = ?

          LIMIT 1
          FOR UPDATE
        `,
        [paymentId, req.auth.userId]
      )

      if (paymentRows.length === 0) {
        throw apiError(404, 'Payment ntiyabonetse.')
      }

      const payment = paymentRows[0]

      if (
        payment.booking_status !== 'pending'
      ) {
        throw apiError(
          409,
          'Booking ntikiri mu gihe cyo kwishyura.'
        )
      }

      if (payment.status === 'processing') {
        if (
          payment.provider_reference === transactionReference
        ) {
          await connection.commit()
          transactionStarted = false

          return res.json({
            success: true,
            message: 'Transaction reference yawe isanzwe yoherejwe isuzumwa.',
            data: {
              paymentId: payment.id,
              status: 'processing',
            },
          })
        }

        throw apiError(
          409,
          'Payment yawe yamaze koherezwa kugira ngo isuzumwe.'
        )
      }

      if (payment.status !== 'pending') {
        throw apiError(
          409,
          'Iyi payment ntishobora kwakira transaction reference.'
        )
      }

      if (payment.method_type === 'cash') {
        throw apiError(
          400,
          'Cash payment ntiyoherezwa na transaction reference. Kurikiza amabwiriza y’ikigo.'
        )
      }

      const [expiryRows] = await connection.execute(
        `
          SELECT
            (expires_at > NOW()) AS hold_is_active
          FROM bookings
          WHERE id = ?
        `,
        [payment.booking_id]
      )

      if (
        expiryRows.length === 0 ||
        Number(expiryRows[0].hold_is_active) !== 1
      ) {
        throw apiError(
          409,
          'Igihe cyo kwishyura cyarangiye. Ongera ukore booking.'
        )
      }

      const previousDetails = payment.transaction_details
        ? (() => {
            try {
              return JSON.parse(payment.transaction_details)
            } catch {
              return {}
            }
          })()
        : {}

      const updatedDetails = JSON.stringify({
        ...previousDetails,
        customerSubmittedReference: transactionReference,
        referenceSubmittedAt: new Date().toISOString(),
      })

      await connection.execute(
        `
          UPDATE payments
          SET
            provider_reference = ?,
            status = 'processing',
            transaction_details = ?
          WHERE id = ?
            AND status = 'pending'
        `,
        [
          transactionReference,
          updatedDetails,
          paymentId,
        ]
      )

      await connection.commit()
      transactionStarted = false

      return res.json({
        success: true,
        message: 'Transaction reference yawe yakiriwe. Payment irimo gusuzumwa.',

        data: {
          paymentId,
          status: 'processing',
          transactionReference,
        },
      })

    } catch (error) {
      if (connection && transactionStarted) {
        try {
          await connection.rollback()
        } catch (rollbackError) {
          console.error('Reference rollback error:', rollbackError)
        }
      }

      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          success: false,
          message: 'Iyi transaction reference yamaze gukoreshwa.',
        })
      }

      next(error)

    } finally {
      if (connection) {
        connection.release()
      }
    }
  }
)

// ==========================================
// GET /api/payments/:paymentId
// Passenger checks own payment status
// ==========================================

router.get('/:paymentId', async (req, res, next) => {
  try {
    const { paymentId } = req.params

    if (!UUID_PATTERN.test(paymentId)) {
      throw apiError(400, 'Payment ID ntabwo yemewe.')
    }

    const [rows] = await pool.execute(
      `
        SELECT
          p.id,
          p.booking_id,
          p.amount,
          p.currency,
          p.provider_name,
          p.provider_reference,
          p.status,
          p.paid_at,
          p.created_at,

          b.booking_reference

        FROM payments p

        INNER JOIN bookings b
          ON b.id = p.booking_id

        WHERE p.id = ?
          AND b.user_id = ?

        LIMIT 1
      `,
      [paymentId, req.auth.userId]
    )

    if (rows.length === 0) {
      throw apiError(404, 'Payment ntiyabonetse.')
    }

    return res.json({
      success: true,
      data: rows[0],
    })

  } catch (error) {
    next(error)
  }
})

export default router
