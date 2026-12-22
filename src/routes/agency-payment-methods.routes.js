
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
  requireRole('agency_admin')
)

const ALLOWED_METHOD_TYPES = [
  'mobile_money',
  'bank_transfer',
  'cash',
  'other',
]

function apiError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function getAgencyId(req) {
  const agencyId = req.auth?.agencyId

  if (!agencyId) {
    throw apiError(
      403,
      'Nta kigo ubarizwamo cyabonetse.'
    )
  }

  return agencyId
}

function normalizeMethod(body) {
  const methodType =
    typeof body.methodType === 'string'
      ? body.methodType.trim()
      : ''

  const providerName =
    typeof body.providerName === 'string'
      ? body.providerName.trim()
      : ''

  const accountName =
    typeof body.accountName === 'string'
      ? body.accountName.trim()
      : ''

  const accountNumber =
    typeof body.accountNumber === 'string'
      ? body.accountNumber.trim()
      : ''

  const merchantCode =
    typeof body.merchantCode === 'string'
      ? body.merchantCode.trim()
      : ''

  const instructions =
    typeof body.instructions === 'string'
      ? body.instructions.trim()
      : ''

  if (!ALLOWED_METHOD_TYPES.includes(methodType)) {
    throw apiError(
      400,
      'Hitamo uburyo bwo kwishyura bwemewe.'
    )
  }

  if (!providerName || providerName.length > 120) {
    throw apiError(
      400,
      'Andika izina rya service cyangwa banki.'
    )
  }

  if (accountName.length > 150) {
    throw apiError(
      400,
      'Account name irarenze.'
    )
  }

  if (accountNumber.length > 100) {
    throw apiError(
      400,
      'Account number irarenze.'
    )
  }

  if (merchantCode.length > 100) {
    throw apiError(
      400,
      'Merchant code irarenze.'
    )
  }

  if (instructions.length > 2000) {
    throw apiError(
      400,
      'Amabwiriza yo kwishyura ni maremare cyane.'
    )
  }

  if (
    ['mobile_money', 'bank_transfer'].includes(methodType) &&
    (!accountName || !accountNumber)
  ) {
    throw apiError(
      400,
      'Andika amazina ya konti na nimero ya konti.'
    )
  }

  return {
    methodType,
    providerName,
    accountName: accountName || null,
    accountNumber: accountNumber || null,
    merchantCode: merchantCode || null,
    instructions: instructions || null,
  }
}

function formatMethod(row) {
  return {
    id: row.id,
    methodType: row.method_type,
    providerName: row.provider_name,
    accountName: row.account_name,
    accountNumber: row.account_number,
    merchantCode: row.merchant_code,
    instructions: row.instructions,
    isActive: Boolean(Number(row.is_active)),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

// ==========================================
// GET /api/agency/payment-methods
// List all payment methods for own agency
// ==========================================

router.get('/', async (req, res, next) => {
  try {
    const agencyId = getAgencyId(req)

    const [rows] = await pool.execute(
      `
        SELECT
          id,
          method_type,
          provider_name,
          account_name,
          account_number,
          merchant_code,
          instructions,
          is_active,
          created_at,
          updated_at

        FROM agency_payment_methods

        WHERE agency_id = ?

        ORDER BY created_at DESC
      `,
      [agencyId]
    )

    return res.json({
      success: true,
      count: rows.length,
      data: rows.map(formatMethod),
    })

  } catch (error) {
    next(error)
  }
})

// ==========================================
// POST /api/agency/payment-methods
// Add a payment method
// ==========================================

router.post('/', async (req, res, next) => {
  try {
    const agencyId = getAgencyId(req)
    const method = normalizeMethod(req.body || {})

    const methodId = randomUUID()

    await pool.execute(
      `
        INSERT INTO agency_payment_methods (
          id,
          agency_id,
          method_type,
          provider_name,
          account_name,
          account_number,
          merchant_code,
          instructions,
          is_active
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
      `,
      [
        methodId,
        agencyId,
        method.methodType,
        method.providerName,
        method.accountName,
        method.accountNumber,
        method.merchantCode,
        method.instructions,
      ]
    )

    const [rows] = await pool.execute(
      `
        SELECT
          id,
          method_type,
          provider_name,
          account_name,
          account_number,
          merchant_code,
          instructions,
          is_active,
          created_at,
          updated_at

        FROM agency_payment_methods

        WHERE id = ?
          AND agency_id = ?

        LIMIT 1
      `,
      [methodId, agencyId]
    )

    return res.status(201).json({
      success: true,
      message: 'Payment method yongewe neza.',
      data: formatMethod(rows[0]),
    })

  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Ubu buryo bwo kwishyura busanzwe buri muri system.',
      })
    }

    next(error)
  }
})

// ==========================================
// PATCH /api/agency/payment-methods/:methodId
// Update a payment method
// ==========================================

router.patch('/:methodId', async (req, res, next) => {
  try {
    const agencyId = getAgencyId(req)
    const { methodId } = req.params

    if (!/^[0-9a-f-]{36}$/i.test(methodId)) {
      throw apiError(400, 'Payment method ID ntabwo yemewe.')
    }

    const [existingRows] = await pool.execute(
      `
        SELECT *
        FROM agency_payment_methods
        WHERE id = ?
          AND agency_id = ?
        LIMIT 1
      `,
      [methodId, agencyId]
    )

    if (existingRows.length === 0) {
      throw apiError(
        404,
        'Payment method ntiyabonetse.'
      )
    }

    const existing = existingRows[0]
    const body = req.body || {}

    const merged = {
      methodType:
        body.methodType ?? existing.method_type,

      providerName:
        body.providerName ?? existing.provider_name,

      accountName:
        body.accountName ?? existing.account_name,

      accountNumber:
        body.accountNumber ?? existing.account_number,

      merchantCode:
        body.merchantCode ?? existing.merchant_code,

      instructions:
        body.instructions ?? existing.instructions,
    }

    const method = normalizeMethod(merged)

    let isActive = Number(existing.is_active) === 1

    if (body.isActive !== undefined) {
      if (
        typeof body.isActive !== 'boolean' &&
        body.isActive !== 0 &&
        body.isActive !== 1
      ) {
        throw apiError(
          400,
          'Payment method status ntabwo yemewe.'
        )
      }

      isActive =
        body.isActive === true ||
        body.isActive === 1
    }

    await pool.execute(
      `
        UPDATE agency_payment_methods
        SET
          method_type = ?,
          provider_name = ?,
          account_name = ?,
          account_number = ?,
          merchant_code = ?,
          instructions = ?,
          is_active = ?,
          updated_at = NOW()

        WHERE id = ?
          AND agency_id = ?
      `,
      [
        method.methodType,
        method.providerName,
        method.accountName,
        method.accountNumber,
        method.merchantCode,
        method.instructions,
        isActive ? 1 : 0,
        methodId,
        agencyId,
      ]
    )

    const [updatedRows] = await pool.execute(
      `
        SELECT
          id,
          method_type,
          provider_name,
          account_name,
          account_number,
          merchant_code,
          instructions,
          is_active,
          created_at,
          updated_at

        FROM agency_payment_methods

        WHERE id = ?
          AND agency_id = ?

        LIMIT 1
      `,
      [methodId, agencyId]
    )

    return res.json({
      success: true,
      message: 'Payment method yahinduwe neza.',
      data: formatMethod(updatedRows[0]),
    })

  } catch (error) {
    next(error)
  }
})

// ==========================================
// DELETE /api/agency/payment-methods/:methodId
// Deactivate a payment method
// ==========================================

router.delete('/:methodId', async (req, res, next) => {
  try {
    const agencyId = getAgencyId(req)
    const { methodId } = req.params

    if (!/^[0-9a-f-]{36}$/i.test(methodId)) {
      throw apiError(400, 'Payment method ID ntabwo yemewe.')
    }

    const [result] = await pool.execute(
      `
        UPDATE agency_payment_methods

        SET
          is_active = 0,
          updated_at = NOW()

        WHERE id = ?
          AND agency_id = ?
          AND is_active = 1
      `,
      [methodId, agencyId]
    )

    if (result.affectedRows === 0) {
      throw apiError(
        404,
        'Payment method ntibonetse cyangwa yamaze guhagarikwa.'
      )
    }

    return res.json({
      success: true,
      message: 'Payment method yahagaritswe neza.',
    })

  } catch (error) {
    next(error)
  }
})

export default router
