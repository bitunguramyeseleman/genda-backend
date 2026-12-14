import { Router } from 'express'

import pool from '../config/database.js'

import {
  requireAuth,
  requireRole,
  requireTrustedOrigin,
} from '../middleware/auth.middleware.js'
const router = Router()
import {
  randomBytes,
  randomUUID,
  createHash,
} from 'node:crypto'
// ==========================================
// PROTECT ALL ADMIN ROUTES
// ==========================================

// Only authenticated Super Admins can access
// endpoints registered in this router.
router.use(
  requireAuth,
  requireRole('super_admin')
)

// ==========================================
// GET /api/admin/dashboard
// SUPER ADMIN DASHBOARD STATISTICS
// ==========================================

router.get('/dashboard', async (req, res, next) => {
  try {
    // Execute dashboard queries in parallel.
    const [
      agencies,
      users,
      buses,
      bookings,
      payments,
      pendingAgencies,
      activeTrips,
      availableSeats,
      recentAgencies,
      recentActivities,
    ] = await Promise.all([

      // 1. Total agencies
      pool.execute(
        `SELECT
           COUNT(*) AS total,
           SUM(status = 'approved') AS approved,
           SUM(status = 'pending') AS pending,
           SUM(status = 'rejected') AS rejected,
           SUM(status = 'suspended') AS suspended
         FROM agencies`
      ),

      // 2. Total users
      pool.execute(
        `SELECT
           COUNT(*) AS total,
           SUM(status = 'active') AS active,
           SUM(status = 'pending') AS pending,
           SUM(status = 'suspended') AS suspended
         FROM users`
      ),

      // 3. Total buses
      pool.execute(
        `SELECT
           COUNT(*) AS total,
           SUM(status = 'active') AS active,
           SUM(status = 'inactive') AS inactive,
           SUM(status = 'maintenance') AS maintenance
         FROM buses`
      ),

      // 4. Total bookings
      pool.execute(
        `SELECT
           COUNT(*) AS total,
           SUM(status = 'confirmed') AS confirmed,
           SUM(status = 'pending') AS pending,
           SUM(status = 'cancelled') AS cancelled
         FROM bookings`
      ),

      // 5. Successful payments
      pool.execute(
        `SELECT
           COUNT(*) AS total,
           COALESCE(SUM(amount), 0) AS total_amount
         FROM payments
         WHERE status = 'successful'`
      ),

      // 6. Agencies awaiting approval
      pool.execute(
        `SELECT COUNT(*) AS total
         FROM agencies
         WHERE status = 'pending'`
      ),

      // 7. Upcoming scheduled and boarding trips
      pool.execute(
        `SELECT COUNT(*) AS total
         FROM trips
         WHERE status IN ('scheduled', 'boarding')
           AND departure_at >= NOW()`
      ),

      // 8. Available seats on upcoming trips
      pool.execute(
        `SELECT COUNT(*) AS total
         FROM trip_seats ts
         INNER JOIN trips t
           ON t.id = ts.trip_id
         WHERE ts.status = 'available'
           AND t.status IN ('scheduled', 'boarding')
           AND t.departure_at >= NOW()`
      ),

      // 9. Recently registered agencies
      pool.execute(
        `SELECT
           id,
           name,
           status,
           created_at
         FROM agencies
         ORDER BY created_at DESC
         LIMIT 5`
      ),

      // 10. Recent system activity
      pool.execute(
        `SELECT
           al.action,
           al.entity_type,
           al.entity_id,
           al.created_at,
           u.full_name AS actor_name
         FROM audit_logs al
         LEFT JOIN users u
           ON u.id = al.actor_user_id
         ORDER BY al.created_at DESC
         LIMIT 8`
      ),
    ])

    // Extract query results
    const agencyStats = agencies[0][0]
    const userStats = users[0][0]
    const busStats = buses[0][0]
    const bookingStats = bookings[0][0]
    const paymentStats = payments[0][0]

    const pendingAgencyCount =
      Number(pendingAgencies[0][0].total || 0)

    const activeTripCount =
      Number(activeTrips[0][0].total || 0)

    const availableSeatCount =
      Number(availableSeats[0][0].total || 0)

    // Return dashboard information
    return res.json({
      success: true,

      data: {
        statistics: {
          agencies: {
            total: Number(agencyStats.total || 0),
            approved: Number(agencyStats.approved || 0),
            pending: Number(agencyStats.pending || 0),
            rejected: Number(agencyStats.rejected || 0),
            suspended: Number(agencyStats.suspended || 0),
          },

          users: {
            total: Number(userStats.total || 0),
            active: Number(userStats.active || 0),
            pending: Number(userStats.pending || 0),
            suspended: Number(userStats.suspended || 0),
          },

          buses: {
            total: Number(busStats.total || 0),
            active: Number(busStats.active || 0),
            inactive: Number(busStats.inactive || 0),
            maintenance: Number(busStats.maintenance || 0),
          },

          bookings: {
            total: Number(bookingStats.total || 0),
            confirmed: Number(bookingStats.confirmed || 0),
            pending: Number(bookingStats.pending || 0),
            cancelled: Number(bookingStats.cancelled || 0),
          },

          payments: {
            successful_count: Number(paymentStats.total || 0),
            successful_amount: String(
              paymentStats.total_amount || '0.00'
            ),
            currency: 'RWF',
          },

          pending_agencies: pendingAgencyCount,
          active_trips: activeTripCount,
          available_seats: availableSeatCount,
        },

        recent_agencies: recentAgencies[0],

        recent_activities: recentActivities[0],
      },

    })

  } catch (error) {
    next(error)
  }
})

// ==========================================
// APPROVE AGENCY
// PATCH /api/admin/agencies/:id/approve
// SUPER ADMIN ONLY
// ==========================================

router.patch(
  '/agencies/:id/approve',
  requireTrustedOrigin,
  async (req, res, next) => {
    let connection

    try {
      const agencyId = req.params.id

      // Validate UUID
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

      if (!uuidPattern.test(agencyId)) {
        return res.status(400).json({
          success: false,
          message: 'Agency ID ntabwo yemewe.',
        })
      }

      connection = await pool.getConnection()

      await connection.beginTransaction()

      // Approve only a pending agency
      const [result] = await connection.execute(
        `UPDATE agencies
         SET
           status = 'approved',
           reviewed_by = ?,
           reviewed_at = NOW(),
           rejection_reason = NULL
         WHERE id = ?
           AND status = 'pending'`,
        [
          req.auth.userId,
          agencyId,
        ]
      )

      if (result.affectedRows !== 1) {
        await connection.rollback()

        const [agencies] = await connection.execute(
          `SELECT id, name, status
           FROM agencies
           WHERE id = ?
           LIMIT 1`,
          [agencyId]
        )

        if (agencies.length === 0) {
          return res.status(404).json({
            success: false,
            message: 'Agency ntiyabonetse.',
          })
        }

        return res.status(409).json({
          success: false,
          message: 'Iyi agency ntabwo ikiri pending.',
          data: agencies[0],
        })
      }

      await connection.commit()

      return res.json({
        success: true,
        message: 'Agency yemejwe neza.',
        data: {
          agency_id: agencyId,
          status: 'approved',
          reviewed_by: req.auth.userId,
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
// ==========================================
// REJECT AGENCY
// PATCH /api/admin/agencies/:id/reject
// SUPER ADMIN ONLY
// ==========================================

router.patch(
  '/agencies/:id/reject',
  requireTrustedOrigin,
  async (req, res, next) => {
    let connection

    try {
      const agencyId = req.params.id

      const reason =
        typeof req.body?.rejection_reason === 'string'
          ? req.body.rejection_reason.trim()
          : ''

      // Validate UUID
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

      if (!uuidPattern.test(agencyId)) {
        return res.status(400).json({
          success: false,
          message: 'Agency ID ntabwo yemewe.',
        })
      }

      // Validate rejection reason
      if (reason.length < 10 || reason.length > 2000) {
        return res.status(400).json({
          success: false,
          message: 'Impamvu yo kwanga igomba kuba hagati y’inyuguti 10 na 2000.',
        })
      }

      connection = await pool.getConnection()

      await connection.beginTransaction()

      // Lock agency row during review
      const [agencies] = await connection.execute(
        `SELECT id, name, status
         FROM agencies
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [agencyId]
      )

      if (agencies.length === 0) {
        await connection.rollback()

        return res.status(404).json({
          success: false,
          message: 'Agency ntiyabonetse.',
        })
      }

      const agency = agencies[0]

      if (agency.status !== 'pending') {
        await connection.rollback()

        return res.status(409).json({
          success: false,
          message: 'Iyi agency ntabwo ikiri pending.',
          data: {
            agency_id: agency.id,
            status: agency.status,
          },
        })
      }

      // Reject agency
      await connection.execute(
        `UPDATE agencies
         SET
           status = 'rejected',
           reviewed_by = ?,
           reviewed_at = NOW(),
           rejection_reason = ?
         WHERE id = ?
           AND status = 'pending'`,
        [
          req.auth.userId,
          reason,
          agencyId,
        ]
      )

      await connection.commit()

      return res.json({
        success: true,
        message: 'Agency yangiwe neza.',
        data: {
          agency_id: agencyId,
          agency_name: agency.name,
          status: 'rejected',
          rejection_reason: reason,
          reviewed_by: req.auth.userId,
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
// ==========================================
// AGENCY STATUS MANAGEMENT
// SUPER ADMIN ONLY
// ==========================================

async function changeAgencyStatus(
  req,
  res,
  next,
  expectedStatus,
  newStatus,
  successMessage
) {
  let connection
  let transactionStarted = false

  try {
    const agencyId = req.params.id

    // Validate UUID
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

    if (!uuidPattern.test(agencyId)) {
      return res.status(400).json({
        success: false,
        message: 'Agency ID ntabwo yemewe.',
      })
    }

    connection = await pool.getConnection()

    await connection.beginTransaction()
    transactionStarted = true

    // Lock agency while changing its status
    const [agencies] = await connection.execute(
      `SELECT id, name, status
       FROM agencies
       WHERE id = ?
       FOR UPDATE`,
      [agencyId]
    )

    if (agencies.length === 0) {
      await connection.rollback()
      transactionStarted = false

      return res.status(404).json({
        success: false,
        message: 'Agency ntiyabonetse.',
      })
    }

    const agency = agencies[0]

    // Verify current status
    if (agency.status !== expectedStatus) {
      await connection.rollback()
      transactionStarted = false

      return res.status(409).json({
        success: false,
        message: 'Imiterere y’iyi agency ntiyemera iki gikorwa.',
        data: {
          agency_id: agency.id,
          current_status: agency.status,
          expected_status: expectedStatus,
        },
      })
    }

    // Change status
    const [result] = await connection.execute(
      `UPDATE agencies
       SET status = ?
       WHERE id = ?
         AND status = ?`,
      [
        newStatus,
        agencyId,
        expectedStatus,
      ]
    )

    if (result.affectedRows !== 1) {
      await connection.rollback()
      transactionStarted = false

      return res.status(409).json({
        success: false,
        message: 'Agency status ntiyahindutse.',
      })
    }

    await connection.commit()
    transactionStarted = false

    return res.json({
      success: true,
      message: successMessage,
      data: {
        agency_id: agency.id,
        agency_name: agency.name,
        previous_status: expectedStatus,
        current_status: newStatus,
      },
    })

  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback()
      transactionStarted = false
    }

    next(error)

  } finally {
    if (connection) {
      connection.release()
    }
  }
}

// ==========================================
// SUSPEND AGENCY
// PATCH /api/admin/agencies/:id/suspend
// APPROVED -> SUSPENDED
// ==========================================

router.patch(
  '/agencies/:id/suspend',
  requireTrustedOrigin,
  (req, res, next) => {
    return changeAgencyStatus(
      req,
      res,
      next,
      'approved',
      'suspended',
      'Agency yahagaritswe neza.'
    )
  }
)

// ==========================================
// REACTIVATE AGENCY
// PATCH /api/admin/agencies/:id/reactivate
// SUSPENDED -> APPROVED
// ==========================================

router.patch(
  '/agencies/:id/reactivate',
  requireTrustedOrigin,
  (req, res, next) => {
    return changeAgencyStatus(
      req,
      res,
      next,
      'suspended',
      'approved',
      'Agency yongeye kwemererwa gukora.'
    )
  }
)

// ==========================================
// GET ALL AGENCIES
// GET /api/admin/agencies
// SUPER ADMIN ONLY
// ==========================================

router.get('/agencies', async (req, res, next) => {
  try {
    // Pagination
    const page = Number(req.query.page) || 1
    const limit = Number(req.query.limit) || 10

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: 'Pagination parameters ntabwo zemewe.',
      })
    }

    const offset = (page - 1) * limit

    // Status filter
    const allowedStatuses = [
      'pending',
      'approved',
      'rejected',
      'suspended',
    ]

    const status =
      typeof req.query.status === 'string'
        ? req.query.status.trim().toLowerCase()
        : 'all'

    if (
      status !== 'all' &&
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Agency status ntabwo yemewe.',
      })
    }

    // Search filter
    const search =
      typeof req.query.search === 'string'
        ? req.query.search.trim().slice(0, 100)
        : ''

    const conditions = []
    const params = []

    if (status !== 'all') {
      conditions.push('a.status = ?')
      params.push(status)
    }

    if (search) {
      conditions.push(`(
        a.name LIKE ?
        OR a.registration_number LIKE ?
        OR a.phone LIKE ?
        OR a.email LIKE ?
      )`)

      const searchValue = `%${search}%`

      params.push(
        searchValue,
        searchValue,
        searchValue,
        searchValue
      )
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : ''

    // Count matching agencies
    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM agencies a
       ${whereClause}`,
      params
    )

    const total = Number(countRows[0].total || 0)

    // Fetch agencies
    const [agencies] = await pool.execute(
      `SELECT
         a.id,
         a.name,
         a.registration_number,
         a.phone,
         a.email,
         a.address,
         a.status,
         a.rejection_reason,
         a.reviewed_at,
         a.created_at,
         a.updated_at,
         creator.full_name AS created_by_name,
         reviewer.full_name AS reviewed_by_name

       FROM agencies a

       LEFT JOIN users creator
         ON creator.id = a.created_by

       LEFT JOIN users reviewer
         ON reviewer.id = a.reviewed_by

       ${whereClause}

       ORDER BY
         CASE a.status
           WHEN 'pending' THEN 1
           WHEN 'approved' THEN 2
           WHEN 'rejected' THEN 3
           WHEN 'suspended' THEN 4
         END,
         a.created_at DESC

       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    )

    return res.json({
      success: true,

      data: agencies,

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },

      filters: {
        status,
        search,
      },
    })

  } catch (error) {
    next(error)
  }
})
// ==========================================
// GET SINGLE AGENCY DETAILS
// GET /api/admin/agencies/:id
// SUPER ADMIN ONLY
// ==========================================

router.get('/agencies/:id', async (req, res, next) => {
  try {
    const agencyId = req.params.id

    // Validate UUID
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

    if (!uuidPattern.test(agencyId)) {
      return res.status(400).json({
        success: false,
        message: 'Agency ID ntabwo yemewe.',
      })
    }

    // Fetch agency details
    const [agencies] = await pool.execute(
      `SELECT
         a.id,
         a.name,
         a.registration_number,
         a.phone,
         a.email,
         a.address,
         a.status,
         a.rejection_reason,
         a.created_at,
         a.updated_at,
         a.reviewed_at,
         a.created_by,
         a.reviewed_by,
         creator.full_name AS created_by_name,
         reviewer.full_name AS reviewed_by_name

       FROM agencies a

       LEFT JOIN users creator
         ON creator.id = a.created_by

       LEFT JOIN users reviewer
         ON reviewer.id = a.reviewed_by

       WHERE a.id = ?
       LIMIT 1`,
      [agencyId]
    )

    if (agencies.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Agency ntiyabonetse.',
      })
    }

    const agency = agencies[0]

    return res.json({
      success: true,
      data: agency,
    })

  } catch (error) {
    next(error)
  }
})
// ==========================================
// CREATE AGENCY ADMIN INVITATION
// POST /api/admin/agencies/:id/admin-invitations
// SUPER ADMIN ONLY
// ==========================================

router.post(
  '/agencies/:id/admin-invitations',
  requireTrustedOrigin,
  async (req, res, next) => {
    let connection
    let transactionStarted = false

    try {
      const agencyId = req.params.id

      const inviteeName =
        typeof req.body?.invitee_name === 'string'
          ? req.body.invitee_name.trim()
          : ''

      const inviteePhone =
        typeof req.body?.invitee_phone === 'string'
          ? req.body.invitee_phone.trim()
          : ''

      const inviteeEmail =
        typeof req.body?.invitee_email === 'string'
          ? req.body.invitee_email.trim().toLowerCase()
          : ''

      // Validate agency UUID
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

      if (!uuidPattern.test(agencyId)) {
        return res.status(400).json({
          success: false,
          message: 'Agency ID ntabwo yemewe.',
        })
      }

      // Validate name
      if (
        inviteeName.length < 2 ||
        inviteeName.length > 150
      ) {
        return res.status(400).json({
          success: false,
          message: 'Amazina agomba kuba hagati y’inyuguti 2 na 150.',
        })
      }

      // Validate phone
      if (
        !/^[+0-9][0-9\s()+-]{6,24}$/.test(inviteePhone)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Telephone ntabwo yemewe.',
        })
      }

      // Validate optional email
      if (
        inviteeEmail &&
        (
          inviteeEmail.length > 190 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteeEmail)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: 'Email ntabwo yemewe.',
        })
      }

      connection = await pool.getConnection()

      await connection.beginTransaction()
      transactionStarted = true

      // ======================================
      // 1. VERIFY AGENCY
      // ======================================

      const [agencies] = await connection.execute(
        `SELECT id, name, status
         FROM agencies
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [agencyId]
      )

      if (agencies.length === 0) {
        await connection.rollback()
        transactionStarted = false

        return res.status(404).json({
          success: false,
          message: 'Agency ntiyabonetse.',
        })
      }

      const agency = agencies[0]

      if (agency.status !== 'approved') {
        await connection.rollback()
        transactionStarted = false

        return res.status(409).json({
          success: false,
          message: 'Agency igomba kuba yemejwe mbere yo guhabwa Admin.',
        })
      }

      // ======================================
      // 2. VERIFY AGENCY ADMIN ROLE EXISTS
      // ======================================

      const [roles] = await connection.execute(
        `SELECT id
         FROM roles
         WHERE name = 'agency_admin'
         LIMIT 1`
      )

      if (roles.length === 0) {
        throw new Error(
          'Role agency_admin ntiyabonetse.'
        )
      }

      // ======================================
      // 3. CHECK EXISTING ADMIN ASSIGNMENT
      // ======================================

      const [existingAdmins] = await connection.execute(
        `SELECT
           aa.id,
           aa.agency_id,
           aa.is_active
         FROM agency_admins aa
         INNER JOIN users u
           ON u.id = aa.user_id
         WHERE u.phone = ?
         LIMIT 1`,
        [inviteePhone]
      )

      if (
        existingAdmins.length > 0 &&
        Number(existingAdmins[0].is_active) === 1
      ) {
        await connection.rollback()
        transactionStarted = false

        return res.status(409).json({
          success: false,
          message: 'Uyu muntu asanzwe ari Agency Admin.',
        })
      }

      // ======================================
      // 4. EXPIRE OLD PENDING INVITATIONS
      // ======================================

      await connection.execute(
        `UPDATE admin_invitations
         SET status = 'expired'
         WHERE agency_id = ?
           AND invitee_phone = ?
           AND status = 'pending'
           AND expires_at <= NOW()`,
        [
          agencyId,
          inviteePhone,
        ]
      )

      // ======================================
      // 5. PREVENT DUPLICATE ACTIVE INVITATION
      // ======================================

      const [existingInvitations] = await connection.execute(
        `SELECT id
         FROM admin_invitations
         WHERE agency_id = ?
           AND invitee_phone = ?
           AND status = 'pending'
           AND expires_at > NOW()
         LIMIT 1`,
        [
          agencyId,
          inviteePhone,
        ]
      )

      if (existingInvitations.length > 0) {
        await connection.rollback()
        transactionStarted = false

        return res.status(409).json({
          success: false,
          message: 'Invitation y’uyu muntu iracyakora.',
        })
      }

      // ======================================
      // 6. GENERATE SECURE INVITATION TOKEN
      // ======================================

      const rawToken = randomBytes(32).toString('base64url')

      const tokenHash = createHash('sha256')
        .update(rawToken)
        .digest('hex')

      const invitationId = randomUUID()

      // ======================================
      // 7. SAVE INVITATION
      // ======================================

      await connection.execute(
        `INSERT INTO admin_invitations (
          id,
          agency_id,
          invited_by,
          invitee_name,
          invitee_phone,
          invitee_email,
          token_hash,
          status,
          expires_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?,
          'pending',
          DATE_ADD(NOW(), INTERVAL 24 HOUR)
        )`,
        [
          invitationId,
          agencyId,
          req.auth.userId,
          inviteeName,
          inviteePhone,
          inviteeEmail || null,
          tokenHash,
        ]
      )

      await connection.commit()
      transactionStarted = false

      // ======================================
      // 8. CREATE INVITATION URL
      // ======================================

      const frontendOrigin = (
        process.env.FRONTEND_URL ||
        'http://localhost:5173'
      ).replace(/\/+$/, '')

      const invitationUrl =
        `${frontendOrigin}/agency-admin/accept-invitation?token=${encodeURIComponent(rawToken)}`

      // ======================================
      // 9. RESPONSE
      // ======================================

      return res.status(201).json({
        success: true,

        message: 'Agency Admin invitation yakozwe neza.',

        data: {
          invitation_id: invitationId,
          agency_id: agency.id,
          agency_name: agency.name,
          invitee_name: inviteeName,
          invitee_phone: inviteePhone,
          invitee_email: inviteeEmail || null,
          status: 'pending',
          expires_in_hours: 24,
          invitation_url: invitationUrl,
        },
      })

    } catch (error) {
      if (connection && transactionStarted) {
        await connection.rollback()
        transactionStarted = false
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