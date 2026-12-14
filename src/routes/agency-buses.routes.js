
import express from 'express'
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

const router = express.Router()

router.use(
  requireAuth,
  requireRole('agency_admin')
)

// ==========================================
// HELPERS
// ==========================================

const validBusStatuses = [
  'active',
  'inactive',
  'maintenance',
]

const validSeatTypes = [
  'standard',
  'vip',
  'accessible',
]

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0
}

function isDuplicateEntry(error) {
  return error?.code === 'ER_DUP_ENTRY'
}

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

// ==========================================
// GET ALL AGENCY BUSES
// GET /api/agency/buses
// ==========================================

router.get('/', async (req, res) => {
  try {
    const agencyId = getAgencyId(req, res)

    if (!agencyId) return

    const search = String(req.query.search || '').trim()

    if (search.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Ijambo ushaka gushakisha ni rirerire cyane.',
      })
    }

    const searchTerm = `%${search}%`

    const [buses] = await pool.execute(
      `
        SELECT
          b.id,
          b.agency_id,
          b.plate_number,
          b.bus_name,
          b.bus_type,
          b.status,
          b.created_at,
          b.updated_at,

          COUNT(bs.id) AS total_seats,

          COALESCE(
            SUM(
              CASE
                WHEN bs.is_active = 1 THEN 1
                ELSE 0
              END
            ),
            0
          ) AS active_seats

        FROM buses b

        LEFT JOIN bus_seats bs
          ON bs.bus_id = b.id

        WHERE b.agency_id = ?
          AND (
            ? = ''
            OR b.plate_number LIKE ?
            OR b.bus_name LIKE ?
          )

        GROUP BY b.id

        ORDER BY b.created_at DESC

        LIMIT 200
      `,
      [
        agencyId,
        search,
        searchTerm,
        searchTerm,
      ]
    )

    return res.json({
      success: true,
      data: buses,
    })

  } catch (error) {
    console.error('Get agency buses error:', error)

    return res.status(500).json({
      success: false,
      message: 'Ntibyashobotse kubona imodoka z’ikigo.',
    })
  }
})

// ==========================================
// CREATE BUS
// POST /api/agency/buses
// ==========================================

// ==========================================
// CREATE BUS WITH SEATS
// POST /api/agency/buses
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
      // BUS INFORMATION
      // ====================================

      const plateNumber = String(
        req.body.plate_number || ''
      ).trim().toUpperCase()

      const busName = String(
        req.body.bus_name || ''
      ).trim()

      const busType = String(
        req.body.bus_type || 'Standard'
      ).trim()

      // ====================================
      // SEAT INFORMATION
      // ====================================

      const seats = req.body.seats

      if (
        !plateNumber ||
        plateNumber.length > 40
      ) {
        return res.status(400).json({
          success: false,
          message: 'Andika plate number nyayo.',
        })
      }

      if (
        !busName ||
        busName.length > 150
      ) {
        return res.status(400).json({
          success: false,
          message: 'Andika izina ry’imodoka.',
        })
      }

      if (
        !busType ||
        busType.length > 80
      ) {
        return res.status(400).json({
          success: false,
          message: 'Andika ubwoko bw’imodoka.',
        })
      }

      if (
        !Array.isArray(seats) ||
        seats.length < 1 ||
        seats.length > 200
      ) {
        return res.status(400).json({
          success: false,
          message: 'Imodoka igomba kugira nibura umwanya umwe kandi ntirenze imyanya 200.',
        })
      }

      // ====================================
      // VALIDATE ALL SEATS
      // ====================================

      const normalizedSeats = []
      const usedSeatNumbers = new Set()

      for (const seat of seats) {
        const seatNumber = String(
          seat?.seat_number || ''
        ).trim().toUpperCase()

        const seatType = String(
          seat?.seat_type || 'standard'
        )

        const seatRow =
          seat?.seat_row === undefined
            ? null
            : seat.seat_row

        const seatColumn =
          seat?.seat_column === undefined
            ? null
            : seat.seat_column

        if (
          !seatNumber ||
          seatNumber.length > 20
        ) {
          return res.status(400).json({
            success: false,
            message: 'Buri mwanya ugomba kugira seat number.',
          })
        }

        if (!validSeatTypes.includes(seatType)) {
          return res.status(400).json({
            success: false,
            message: `Ubwoko bw’umwanya ${seatNumber} ntibwemewe.`,
          })
        }

        if (
          seatRow !== null &&
          (
            !isPositiveInteger(seatRow) ||
            seatRow > 100
          )
        ) {
          return res.status(400).json({
            success: false,
            message: `Row ya seat ${seatNumber} siyo.`,
          })
        }

        if (
          seatColumn !== null &&
          (
            !isPositiveInteger(seatColumn) ||
            seatColumn > 100
          )
        ) {
          return res.status(400).json({
            success: false,
            message: `Column ya seat ${seatNumber} siyo.`,
          })
        }

        const normalizedNumber =
          seatNumber.toLowerCase()

        if (usedSeatNumbers.has(normalizedNumber)) {
          return res.status(400).json({
            success: false,
            message: `Seat number ${seatNumber} yagarutswemo kabiri.`,
          })
        }

        usedSeatNumbers.add(normalizedNumber)

        normalizedSeats.push({
          seat_number: seatNumber,
          seat_type: seatType,
          seat_row: seatRow,
          seat_column: seatColumn,
        })
      }

      // ====================================
      // START DATABASE TRANSACTION
      // ====================================

      connection = await pool.getConnection()

      await connection.beginTransaction()

      transactionStarted = true

      // Confirm agency is approved.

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
          message: 'Ikigo cyawe nticyemewe gukora registration y’imodoka.',
        })
      }

      // ====================================
      // INSERT BUS
      // ====================================

      const busId = randomUUID()

      await connection.execute(
        `
          INSERT INTO buses (
            id,
            agency_id,
            plate_number,
            bus_name,
            bus_type,
            status,
            created_by
          )
          VALUES (?, ?, ?, ?, ?, 'active', ?)
        `,
        [
          busId,
          agencyId,
          plateNumber,
          busName,
          busType,
          req.auth.userId,
        ]
      )

      // ====================================
      // INSERT ALL BUS SEATS
      // ====================================

      const createdSeats = []

      for (const seat of normalizedSeats) {
        const seatId = randomUUID()

        await connection.execute(
          `
            INSERT INTO bus_seats (
              id,
              bus_id,
              seat_number,
              seat_type,
              seat_row,
              seat_column,
              is_active
            )
            VALUES (?, ?, ?, ?, ?, ?, 1)
          `,
          [
            seatId,
            busId,
            seat.seat_number,
            seat.seat_type,
            seat.seat_row,
            seat.seat_column,
          ]
        )

        createdSeats.push({
          id: seatId,
          bus_id: busId,
          seat_number: seat.seat_number,
          seat_type: seat.seat_type,
          seat_row: seat.seat_row,
          seat_column: seat.seat_column,
          is_active: 1,
        })
      }

      // ====================================
      // COMMIT TRANSACTION
      // ====================================

      await connection.commit()
      transactionStarted = false

      return res.status(201).json({
        success: true,
        message: 'Imodoka n’imyanya yayo byabitswe neza.',

        data: {
          bus: {
            id: busId,
            agency_id: agencyId,
            plate_number: plateNumber,
            bus_name: busName,
            bus_type: busType,
            status: 'active',
            total_seats: createdSeats.length,
            active_seats: createdSeats.length,
          },

          seats: createdSeats,
        },
      })

    } catch (error) {
      if (connection && transactionStarted) {
        await connection.rollback()
        transactionStarted = false
      }

      if (isDuplicateEntry(error)) {
        const errorMessage = String(error.message || '')

        if (
          errorMessage.includes('uq_buses_plate_number')
        ) {
          return res.status(409).json({
            success: false,
            message: 'Iyi plate number isanzwe ikoreshwa.',
          })
        }

        if (
          errorMessage.includes('uq_bus_seats_bus_number')
        ) {
          return res.status(409).json({
            success: false,
            message: 'Hari seat number isanzwe iri muri iyi modoka.',
          })
        }

        return res.status(409).json({
          success: false,
          message: 'Hari amakuru asanzwe ari muri database.',
        })
      }

      console.error(
        'Create bus with seats error:',
        error
      )

      return res.status(500).json({
        success: false,
        message: 'Ntibyashobotse kubika imodoka n’imyanya yayo.',
      })

    } finally {
      if (connection) {
        connection.release()
      }
    }
  }
)

// ==========================================
// UPDATE BUS
// PATCH /api/agency/buses/:busId
// ==========================================

router.patch(
  '/:busId',
  requireTrustedOrigin,
  async (req, res) => {
    try {
      const agencyId = getAgencyId(req, res)

      if (!agencyId) return

      const { busId } = req.params

      const updates = []
      const values = []

      if (req.body.plate_number !== undefined) {
        const plateNumber = String(
          req.body.plate_number
        ).trim().toUpperCase()

        if (
          !plateNumber ||
          plateNumber.length > 40
        ) {
          return res.status(400).json({
            success: false,
            message: 'Plate number siyo.',
          })
        }

        updates.push('plate_number = ?')
        values.push(plateNumber)
      }

      if (req.body.bus_name !== undefined) {
        const busName = String(
          req.body.bus_name
        ).trim()

        if (
          !busName ||
          busName.length > 150
        ) {
          return res.status(400).json({
            success: false,
            message: 'Izina ry’imodoka si ryo.',
          })
        }

        updates.push('bus_name = ?')
        values.push(busName)
      }

      if (req.body.bus_type !== undefined) {
        const busType = String(
          req.body.bus_type
        ).trim()

        if (
          !busType ||
          busType.length > 80
        ) {
          return res.status(400).json({
            success: false,
            message: 'Ubwoko bw’imodoka si bwo.',
          })
        }

        updates.push('bus_type = ?')
        values.push(busType)
      }

      if (req.body.status !== undefined) {
        const status = String(req.body.status)

        if (!validBusStatuses.includes(status)) {
          return res.status(400).json({
            success: false,
            message: 'Imiterere y’imodoka ntiyemewe.',
          })
        }

        updates.push('status = ?')
        values.push(status)
      }

      if (updates.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Nta makuru mashya watanze.',
        })
      }

      const [result] = await pool.execute(
        `
          UPDATE buses

          SET ${updates.join(', ')}

          WHERE id = ?
            AND agency_id = ?
        `,
        [
          ...values,
          busId,
          agencyId,
        ]
      )

      if (result.affectedRows === 0) {
        const [existing] = await pool.execute(
          `
            SELECT id
            FROM buses
            WHERE id = ?
              AND agency_id = ?
          `,
          [busId, agencyId]
        )

        if (existing.length === 0) {
          return res.status(404).json({
            success: false,
            message: 'Iyi modoka ntiyabonetse.',
          })
        }
      }

      return res.json({
        success: true,
        message: 'Amakuru y’imodoka yahinduwe neza.',
      })

    } catch (error) {
      if (isDuplicateEntry(error)) {
        return res.status(409).json({
          success: false,
          message: 'Iyi plate number isanzwe ikoreshwa.',
        })
      }

      console.error('Update agency bus error:', error)

      return res.status(500).json({
        success: false,
        message: 'Ntibyashobotse guhindura imodoka.',
      })
    }
  }
)

// ==========================================
// GET BUS SEATS
// GET /api/agency/buses/:busId/seats
// ==========================================

router.get(
  '/:busId/seats',
  async (req, res) => {
    try {
      const agencyId = getAgencyId(req, res)

      if (!agencyId) return

      const { busId } = req.params

      const [buses] = await pool.execute(
        `
          SELECT id, bus_name, plate_number
          FROM buses
          WHERE id = ?
            AND agency_id = ?
          LIMIT 1
        `,
        [busId, agencyId]
      )

      if (buses.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Iyi modoka ntiyabonetse.',
        })
      }

      const [seats] = await pool.execute(
        `
          SELECT
            id,
            bus_id,
            seat_number,
            seat_type,
            seat_row,
            seat_column,
            is_active,
            created_at

          FROM bus_seats

          WHERE bus_id = ?

          ORDER BY
            seat_row IS NULL,
            seat_row,
            seat_column IS NULL,
            seat_column,
            seat_number
        `,
        [busId]
      )

      return res.json({
        success: true,
        data: {
          bus: buses[0],
          seats,
        },
      })

    } catch (error) {
      console.error('Get bus seats error:', error)

      return res.status(500).json({
        success: false,
        message: 'Ntibyashobotse kubona imyanya y’imodoka.',
      })
    }
  }
)

// ==========================================
// ADD BUS SEATS
// POST /api/agency/buses/:busId/seats
// ==========================================

router.post(
  '/:busId/seats',
  requireTrustedOrigin,
  async (req, res) => {
    let connection

    try {
      const agencyId = getAgencyId(req, res)

      if (!agencyId) return

      const { busId } = req.params

      const seats = req.body.seats

      if (
        !Array.isArray(seats) ||
        seats.length === 0 ||
        seats.length > 200
      ) {
        return res.status(400).json({
          success: false,
          message: 'Tanga imyanya iri hagati ya 1 na 200.',
        })
      }

      // Validate all seats before starting transaction.

      const usedSeatNumbers = new Set()

      for (const seat of seats) {
        const seatNumber = String(
          seat?.seat_number || ''
        ).trim()

        const seatType = String(
          seat?.seat_type || 'standard'
        )

        const seatRow =
          seat?.seat_row === undefined
            ? null
            : seat.seat_row

        const seatColumn =
          seat?.seat_column === undefined
            ? null
            : seat.seat_column

        if (
          !seatNumber ||
          seatNumber.length > 20
        ) {
          return res.status(400).json({
            success: false,
            message: 'Buri mwanya ugomba kugira seat number.',
          })
        }

        if (!validSeatTypes.includes(seatType)) {
          return res.status(400).json({
            success: false,
            message: `Ubwoko bw'umwanya ${seatNumber} si bwo.`,
          })
        }

        if (
          seatRow !== null &&
          (!isPositiveInteger(seatRow) || seatRow > 100)
        ) {
          return res.status(400).json({
            success: false,
            message: `Row ya seat ${seatNumber} siyo.`,
          })
        }

        if (
          seatColumn !== null &&
          (!isPositiveInteger(seatColumn) || seatColumn > 100)
        ) {
          return res.status(400).json({
            success: false,
            message: `Column ya seat ${seatNumber} siyo.`,
          })
        }

        const normalizedNumber = seatNumber.toLowerCase()

        if (usedSeatNumbers.has(normalizedNumber)) {
          return res.status(400).json({
            success: false,
            message: `Seat number ${seatNumber} yagarutswemo kabiri.`,
          })
        }

        usedSeatNumbers.add(normalizedNumber)
      }

      // Confirm that this bus belongs to the logged-in agency.

      const [buses] = await pool.execute(
        `
          SELECT id
          FROM buses
          WHERE id = ?
            AND agency_id = ?
          LIMIT 1
        `,
        [busId, agencyId]
      )

      if (buses.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Iyi modoka ntiyabonetse.',
        })
      }

      // Insert all seats in one transaction.

      connection = await pool.getConnection()

      await connection.beginTransaction()

      const createdSeats = []

      for (const seat of seats) {
        const seatId = randomUUID()

        const seatNumber = String(
          seat.seat_number
        ).trim()

        const seatType = seat.seat_type || 'standard'

        const seatRow =
          seat.seat_row === undefined
            ? null
            : seat.seat_row

        const seatColumn =
          seat.seat_column === undefined
            ? null
            : seat.seat_column

        await connection.execute(
          `
            INSERT INTO bus_seats (
              id,
              bus_id,
              seat_number,
              seat_type,
              seat_row,
              seat_column,
              is_active
            )

            VALUES (?, ?, ?, ?, ?, ?, 1)
          `,
          [
            seatId,
            busId,
            seatNumber,
            seatType,
            seatRow,
            seatColumn,
          ]
        )

        createdSeats.push({
          id: seatId,
          bus_id: busId,
          seat_number: seatNumber,
          seat_type: seatType,
          seat_row: seatRow,
          seat_column: seatColumn,
          is_active: 1,
        })
      }

      await connection.commit()

      return res.status(201).json({
        success: true,
        message: 'Imyanya y’imodoka yongewe neza.',
        data: createdSeats,
      })

    } catch (error) {
      if (connection) {
        await connection.rollback()
      }

      if (isDuplicateEntry(error)) {
        return res.status(409).json({
          success: false,
          message: 'Hari seat number isanzwe iri muri iyi modoka.',
        })
      }

      console.error('Add bus seats error:', error)

      return res.status(500).json({
        success: false,
        message: 'Ntibyashobotse kongeramo imyanya.',
      })

    } finally {
      if (connection) {
        connection.release()
      }
    }
  }
)

// ==========================================
// UPDATE BUS SEAT
// PATCH /api/agency/buses/:busId/seats/:seatId
// ==========================================

router.patch(
  '/:busId/seats/:seatId',
  requireTrustedOrigin,
  async (req, res) => {
    try {
      const agencyId = getAgencyId(req, res)

      if (!agencyId) return

      const { busId, seatId } = req.params

      const updates = []
      const values = []

      if (req.body.seat_number !== undefined) {
        const seatNumber = String(
          req.body.seat_number
        ).trim()

        if (
          !seatNumber ||
          seatNumber.length > 20
        ) {
          return res.status(400).json({
            success: false,
            message: 'Seat number siyo.',
          })
        }

        updates.push('bs.seat_number = ?')
        values.push(seatNumber)
      }

      if (req.body.seat_type !== undefined) {
        const seatType = String(req.body.seat_type)

        if (!validSeatTypes.includes(seatType)) {
          return res.status(400).json({
            success: false,
            message: 'Ubwoko bw’umwanya ntibwemewe.',
          })
        }

        updates.push('bs.seat_type = ?')
        values.push(seatType)
      }

      if (req.body.seat_row !== undefined) {
        const seatRow = req.body.seat_row

        if (
          seatRow !== null &&
          (!isPositiveInteger(seatRow) || seatRow > 100)
        ) {
          return res.status(400).json({
            success: false,
            message: 'Seat row siyo.',
          })
        }

        updates.push('bs.seat_row = ?')
        values.push(seatRow)
      }

      if (req.body.seat_column !== undefined) {
        const seatColumn = req.body.seat_column

        if (
          seatColumn !== null &&
          (!isPositiveInteger(seatColumn) || seatColumn > 100)
        ) {
          return res.status(400).json({
            success: false,
            message: 'Seat column siyo.',
          })
        }

        updates.push('bs.seat_column = ?')
        values.push(seatColumn)
      }

      if (req.body.is_active !== undefined) {
        if (
          req.body.is_active !== true &&
          req.body.is_active !== false &&
          req.body.is_active !== 0 &&
          req.body.is_active !== 1
        ) {
          return res.status(400).json({
            success: false,
            message: 'Imiterere y’umwanya si yo.',
          })
        }

        updates.push('bs.is_active = ?')
        values.push(req.body.is_active ? 1 : 0)
      }

      if (updates.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Nta makuru mashya watanze.',
        })
      }

      const [result] = await pool.execute(
        `
          UPDATE bus_seats bs

          INNER JOIN buses b
            ON b.id = bs.bus_id

          SET ${updates.join(', ')}

          WHERE bs.id = ?
            AND bs.bus_id = ?
            AND b.agency_id = ?
        `,
        [
          ...values,
          seatId,
          busId,
          agencyId,
        ]
      )

      if (result.affectedRows === 0) {
        const [existing] = await pool.execute(
          `
            SELECT bs.id

            FROM bus_seats bs

            INNER JOIN buses b
              ON b.id = bs.bus_id

            WHERE bs.id = ?
              AND bs.bus_id = ?
              AND b.agency_id = ?
          `,
          [
            seatId,
            busId,
            agencyId,
          ]
        )

        if (existing.length === 0) {
          return res.status(404).json({
            success: false,
            message: 'Uyu mwanya ntiwabonetse.',
          })
        }
      }

      return res.json({
        success: true,
        message: 'Amakuru y’umwanya yahinduwe neza.',
      })

    } catch (error) {
      if (isDuplicateEntry(error)) {
        return res.status(409).json({
          success: false,
          message: 'Iyi seat number isanzwe ikoreshwa muri iyi modoka.',
        })
      }

      console.error('Update bus seat error:', error)

      return res.status(500).json({
        success: false,
        message: 'Ntibyashobotse guhindura umwanya.',
      })
    }
  }
)

export default router
