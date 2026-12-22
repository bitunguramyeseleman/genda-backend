import { Router } from 'express'

import {
  randomBytes,
  randomUUID,
  createHash,
} from 'node:crypto'

import pool from '../config/database.js'
import {
  hashPassword,
  verifyPassword,
} from '../utils/password.js'

const router = Router()

// ==========================================
// SECURITY CONFIGURATION
// ==========================================

const COOKIE_NAME = 'genda_session'

const SESSION_DAYS = 7
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000

const isProduction = process.env.NODE_ENV === 'production'

const FRONTEND_ORIGIN = new URL(
  process.env.FRONTEND_URL || 'http://localhost:5173'
).origin

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
  maxAge: SESSION_MS,
}

// ==========================================
// AUTH RESPONSE CACHE PROTECTION
// ==========================================

router.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Pragma', 'no-cache')
  next()
})

// ==========================================
// TRUSTED ORIGIN CHECK
// ==========================================

function isTrustedOrigin(req) {
  const origin = req.get('origin')

  // In production, browser requests must have
  // the configured frontend origin.
  if (isProduction && !origin) {
    return false
  }

  // Allow requests without Origin in development
  // for local terminal testing.
  if (!origin && !isProduction) {
    return true
  }

  return origin === FRONTEND_ORIGIN
}

function requireTrustedOrigin(req, res) {
  if (isTrustedOrigin(req)) {
    return true
  }

  res.status(403).json({
    success: false,
    message: 'Request origin ntiyemewe.',
  })

  return false
}

// ==========================================
// TOKEN HASHING
// ==========================================

function hashToken(token) {
  return createHash('sha256')
    .update(token)
    .digest('hex')
}

// ==========================================
// COOKIE READING
// ==========================================

function getSessionCookie(req) {
  const cookieHeader = req.headers.cookie

  if (!cookieHeader) {
    return null
  }

  const cookies = cookieHeader.split(';')

  for (const cookie of cookies) {
    const separator = cookie.indexOf('=')

    if (separator === -1) continue

    const name = cookie.slice(0, separator).trim()
    const value = cookie.slice(separator + 1).trim()

    if (name === COOKIE_NAME) {
      // randomBytes(48).toString('base64url') = 64 chars
      if (!/^[A-Za-z0-9_-]{64}$/.test(value)) {
        return null
      }

      return value
    }
  }

  return null
}

// ==========================================
// RATE LIMITING
// ==========================================

// Local, in-memory protection.
// Production with multiple server instances should
// use a shared rate limiter such as Redis.

const failedAttempts = new Map()

const RATE_WINDOW_MS = 15 * 60 * 1000

const IP_LIMIT = 20
const PHONE_LIMIT = 5

let requestCounter = 0

function makeRateKeys(req, phone) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown'

  const ipHash = createHash('sha256')
    .update(ip)
    .digest('hex')

  const phoneHash = createHash('sha256')
    .update(phone.toLowerCase())
    .digest('hex')

  return [
    {
      key: `ip:${ipHash}`,
      limit: IP_LIMIT,
    },
    {
      key: `phone:${phoneHash}`,
      limit: PHONE_LIMIT,
    },
  ]
}

function cleanupRateLimit() {
  requestCounter++

  if (requestCounter % 100 !== 0) {
    return
  }

  const now = Date.now()

  for (const [key, bucket] of failedAttempts.entries()) {
    if (bucket.resetAt <= now) {
      failedAttempts.delete(key)
    }
  }

  // Prevent unbounded memory growth.
  while (failedAttempts.size > 10000) {
    const oldestKey = failedAttempts.keys().next().value

    if (!oldestKey) break

    failedAttempts.delete(oldestKey)
  }
}

function getBlockedTime(rateKeys) {
  const now = Date.now()
  let blockedTime = 0

  for (const item of rateKeys) {
    const bucket = failedAttempts.get(item.key)

    if (
      bucket &&
      bucket.resetAt > now &&
      bucket.count >= item.limit
    ) {
      blockedTime = Math.max(
        blockedTime,
        bucket.resetAt - now
      )
    }
  }

  return blockedTime
}

function recordFailedAttempt(rateKeys) {
  const now = Date.now()

  for (const item of rateKeys) {
    let bucket = failedAttempts.get(item.key)

    if (!bucket || bucket.resetAt <= now) {
      bucket = {
        count: 0,
        resetAt: now + RATE_WINDOW_MS,
      }
    }

    bucket.count++

    failedAttempts.set(item.key, bucket)
  }

  cleanupRateLimit()
}

function clearFailedAttempts(rateKeys) {
  for (const item of rateKeys) {
    failedAttempts.delete(item.key)
  }
}

// ==========================================
// DUMMY PASSWORD HASH
// ==========================================

// Used to reduce timing differences when a phone
// number does not exist in the database.

const dummyPassword = randomBytes(32).toString('base64url')

const dummyPasswordHashPromise = hashPassword(dummyPassword)

// ==========================================
// USER ROLE MANAGEMENT
// ==========================================

async function getUserRoles(userId) {
  const [rows] = await pool.execute(
    `SELECT r.name
     FROM roles r
     INNER JOIN user_roles ur
       ON ur.role_id = r.id
     WHERE ur.user_id = ?
     ORDER BY CASE r.name
       WHEN 'super_admin' THEN 1
       WHEN 'agency_admin' THEN 2
       WHEN 'passenger' THEN 3
       ELSE 4
     END`,
    [userId]
  )

  return rows.map((row) => row.name)
}

function getPrimaryRole(roles) {
  const priority = [
    'super_admin',
    'agency_admin',
    'passenger',
  ]

  return priority.find((role) => roles.includes(role)) || null
}

// ==========================================
// AGENCY ADMIN VERIFICATION
// ==========================================

async function getAgencyAssignment(userId) {
  const [rows] = await pool.execute(
    `SELECT aa.agency_id
     FROM agency_admins aa
     INNER JOIN agencies a
       ON a.id = aa.agency_id
     WHERE aa.user_id = ?
       AND aa.is_active = 1
       AND a.status = 'approved'
     LIMIT 1`,
    [userId]
  )

  return rows[0] || null
}

// ==========================================
// CLEAR SESSION COOKIE
// ==========================================

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  })
}

// ==========================================
// POST /api/auth/register
// ==========================================

router.post('/register', async (req, res, next) => {
  let connection
  let transactionStarted = false

  try {
    if (!requireTrustedOrigin(req, res)) {
      return
    }

    const fullName =
      typeof req.body?.fullName === 'string'
        ? req.body.fullName.trim()
        : ''

    const phone =
      typeof req.body?.phone === 'string'
        ? req.body.phone.trim()
        : ''

    const password =
      typeof req.body?.password === 'string'
        ? req.body.password
        : ''

    // Validate full name
    if (
      fullName.length < 2 ||
      fullName.length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: 'Amazina agomba kuba hagati y’inyuguti 2 na 150.',
      })
    }

    // Validate phone
    if (
      !phone ||
      phone.length > 25 ||
      !/^[+0-9][0-9\s()+-]{6,24}$/.test(phone)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Shyiramo numero ya telefone yemewe.',
      })
    }

    // Validate password
    if (
      password.length < 8 ||
      password.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message: 'Password igomba kuba hagati y’inyuguti 8 na 128.',
      })
    }

    // Hash password before opening the transaction.
    const passwordHash = await hashPassword(password)

    const userId = randomUUID()
    const sessionId = randomUUID()

    const sessionToken = randomBytes(48).toString('base64url')
    const sessionHash = hashToken(sessionToken)

    connection = await pool.getConnection()

    await connection.beginTransaction()
    transactionStarted = true

    // Check whether this phone already has an account.
    const [existingUsers] = await connection.execute(
      `SELECT id
       FROM users
       WHERE phone = ?
       LIMIT 1
       FOR UPDATE`,
      [phone]
    )

    if (existingUsers.length > 0) {
      await connection.rollback()
      transactionStarted = false

      return res.status(409).json({
        success: false,
        message: 'Iyi numero isanzwe ifite konti muri GendaCom.',
        code: 'PHONE_ALREADY_REGISTERED',
      })
    }

    // Find the passenger role.
    const [roleRows] = await connection.execute(
      `SELECT id
       FROM roles
       WHERE name = 'passenger'
       LIMIT 1`
    )

    if (roleRows.length === 0) {
      throw new Error('Passenger role not found in roles table.')
    }

    const passengerRoleId = roleRows[0].id

    // Create passenger account.
    await connection.execute(
      `INSERT INTO users (
        id,
        full_name,
        phone,
        password_hash,
        status
      ) VALUES (?, ?, ?, ?, 'active')`,
      [
        userId,
        fullName,
        phone,
        passwordHash,
      ]
    )

    // Assign passenger role.
    await connection.execute(
      `INSERT INTO user_roles (
        user_id,
        role_id,
        assigned_by
      ) VALUES (?, ?, NULL)`,
      [
        userId,
        passengerRoleId,
      ]
    )

    // Create authenticated session.
    await connection.execute(
      `INSERT INTO user_sessions (
        id,
        user_id,
        refresh_token_hash,
        ip_address,
        user_agent,
        expires_at
      ) VALUES (
        ?, ?, ?, ?, ?,
        DATE_ADD(NOW(), INTERVAL 7 DAY)
      )`,
      [
        sessionId,
        userId,
        sessionHash,
        req.ip || null,
        req.get('user-agent') || null,
      ]
    )

    await connection.commit()
    transactionStarted = false

    // Automatically log in the new passenger.
    res.cookie(
      COOKIE_NAME,
      sessionToken,
      cookieOptions
    )

    return res.status(201).json({
      success: true,
      message: 'Konti yawe ya GendaCom yakozwe neza.',
      user: {
        id: userId,
        full_name: fullName,
        phone,
        role: 'passenger',
        roles: ['passenger'],
        agency_id: null,
      },
      redirectTo: '/',
    })

  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback()
      transactionStarted = false
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Iyi numero isanzwe ifite konti muri GendaCom.',
        code: 'PHONE_ALREADY_REGISTERED',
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
// POST /api/auth/login
// ==========================================

router.post('/login', async (req, res, next) => {
  try {
    if (!requireTrustedOrigin(req, res)) {
      return
    }

    const phone =
      typeof req.body?.phone === 'string'
        ? req.body.phone.trim()
        : ''

    const password =
      typeof req.body?.password === 'string'
        ? req.body.password
        : ''

    if (
      !phone ||
      phone.length > 25 ||
      !/^[+0-9][0-9\s()+-]{6,24}$/.test(phone) ||
      !password ||
      password.length > 256
    ) {
      return res.status(400).json({
        success: false,
        message: 'Shyiramo telephone na password byemewe.',
      })
    }

    // Rate limit by both IP and phone.
    const rateKeys = makeRateKeys(req, phone)

    const blockedTime = getBlockedTime(rateKeys)

    if (blockedTime > 0) {
      res.setHeader(
        'Retry-After',
        String(Math.ceil(blockedTime / 1000))
      )

      return res.status(429).json({
        success: false,
        message:
          'Wagerageje kwinjira inshuro nyinshi. Ongera ugerageze nyuma.',
      })
    }

    // Find user.
    const [users] = await pool.execute(
      `SELECT
         id,
         full_name,
         phone,
         email,
         password_hash,
         status
       FROM users
       WHERE phone = ?
       LIMIT 1`,
      [phone]
    )

    const user = users[0] || null

    // Always perform password verification,
    // even when the account does not exist.
    const storedHash = user
      ? user.password_hash
      : await dummyPasswordHashPromise

    const passwordIsValid = await verifyPassword(
      password,
      storedHash
    )

    // Use the same error for incorrect phone,
    // incorrect password and inactive account.
    if (
      !user ||
      !passwordIsValid ||
      user.status !== 'active'
    ) {
      recordFailedAttempt(rateKeys)

      return res.status(401).json({
        success: false,
        message: 'Telephone cyangwa password si byo.',
      })
    }

    // Get user roles.
    const roles = await getUserRoles(user.id)

    const role = getPrimaryRole(roles)

    if (!role) {
      return res.status(403).json({
        success: false,
        message: 'Konti yawe nta ruhushya ifite.',
      })
    }

    // Verify Agency Admin assignment.
    let agencyId = null

    if (role === 'agency_admin') {
      const assignment = await getAgencyAssignment(user.id)

      if (!assignment) {
        return res.status(403).json({
          success: false,
          message: 'Agency yashinzwe gucunga ntikora.',
        })
      }

      agencyId = assignment.agency_id
    }

    // Generate a fresh random session secret.
    const sessionToken = randomBytes(48).toString('base64url')

    const sessionHash = hashToken(sessionToken)

    const sessionId = randomUUID()

    // Use a transaction for session creation and
    // last-login update.
    const connection = await pool.getConnection()

    try {
      await connection.beginTransaction()

      await connection.execute(
        `INSERT INTO user_sessions (
          id,
          user_id,
          refresh_token_hash,
          ip_address,
          user_agent,
          expires_at
        ) VALUES (
          ?, ?, ?, ?, ?,
          DATE_ADD(NOW(), INTERVAL 7 DAY)
        )`,
        [
          sessionId,
          user.id,
          sessionHash,
          req.ip || null,
          req.get('user-agent') || null,
        ]
      )

      await connection.execute(
        `UPDATE users
         SET last_login_at = NOW()
         WHERE id = ?`,
        [user.id]
      )

      await connection.commit()

    } catch (error) {
      await connection.rollback()
      throw error

    } finally {
      connection.release()
    }

    // Login succeeded.
    clearFailedAttempts(rateKeys)

    // Set HttpOnly session cookie.
    res.cookie(
      COOKIE_NAME,
      sessionToken,
      cookieOptions
    )

    const destinations = {
      super_admin: '/developer/center/big',
      agency_admin: '/agency/center',
      passenger: '/',
    }

    return res.json({
      success: true,
      message: 'Winjiye muri GendaCom neza.',

      user: {
        id: user.id,
        full_name: user.full_name,
        phone: user.phone,
        email: user.email,
        role,
        roles,
        agency_id: agencyId,
      },

      redirectTo: destinations[role],
    })

  } catch (error) {
    next(error)
  }
})

// ==========================================
// ACCEPT AGENCY ADMIN INVITATION
// POST /api/auth/agency-invitations/accept
// ==========================================

router.post(
  '/agency-invitations/accept',
  async (req, res, next) => {
    let connection
    let transactionStarted = false

    try {
      // Verify trusted frontend origin
      if (!requireTrustedOrigin(req, res)) {
        return
      }

      const token =
        typeof req.body?.token === 'string'
          ? req.body.token.trim()
          : ''

      const password =
        typeof req.body?.password === 'string'
          ? req.body.password
          : ''

      const confirmPassword =
        typeof req.body?.confirm_password === 'string'
          ? req.body.confirm_password
          : ''

      // Validate invitation token
      if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
        return res.status(400).json({
          success: false,
          message: 'Invitation token ntabwo yemewe.',
        })
      }

      // Validate password
      if (
        password.length < 12 ||
        password.length > 128
      ) {
        return res.status(400).json({
          success: false,
          message: 'Password igomba kuba hagati y’inyuguti 12 na 128.',
        })
      }

      if (password !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: 'Password ebyiri ntizihuye.',
        })
      }

      // Hash invitation token
      const tokenHash = createHash('sha256')
        .update(token)
        .digest('hex')

      connection = await pool.getConnection()

      await connection.beginTransaction()
      transactionStarted = true

      // ======================================
      // 1. FIND AND LOCK INVITATION
      // ======================================

      const [invitations] = await connection.execute(
        `SELECT
           i.id,
           i.agency_id,
           i.invited_by,
           i.invitee_name,
           i.invitee_phone,
           i.invitee_email,
           i.status,
           i.expires_at,
           (i.expires_at > NOW()) AS is_valid,
           a.name AS agency_name,
           a.status AS agency_status

         FROM admin_invitations i

         INNER JOIN agencies a
           ON a.id = i.agency_id

         WHERE i.token_hash = ?
         LIMIT 1
         FOR UPDATE`,
        [tokenHash]
      )

      if (invitations.length === 0) {
        await connection.rollback()
        transactionStarted = false

        return res.status(400).json({
          success: false,
          message: 'Invitation ntabwo ibaho cyangwa ntiyemewe.',
        })
      }

      const invitation = invitations[0]

      // ======================================
      // 2. CHECK INVITATION STATUS
      // ======================================

      if (invitation.status !== 'pending') {
        await connection.rollback()
        transactionStarted = false

        return res.status(409).json({
          success: false,
          message: 'Invitation yarakoreshejwe cyangwa yarahagaritswe.',
        })
      }

      // ======================================
      // 3. CHECK EXPIRATION
      // ======================================

      if (Number(invitation.is_valid) !== 1) {
        await connection.execute(
          `UPDATE admin_invitations
           SET status = 'expired'
           WHERE id = ?
             AND status = 'pending'`,
          [invitation.id]
        )

        await connection.commit()
        transactionStarted = false

        return res.status(410).json({
          success: false,
          message: 'Invitation yarangiye. Saba Super Admin kugutumira bundi bushya.',
        })
      }

      // ======================================
      // 4. VERIFY AGENCY STATUS
      // ======================================

      if (invitation.agency_status !== 'approved') {
        await connection.rollback()
        transactionStarted = false

        return res.status(409).json({
          success: false,
          message: 'Agency yawe ntabwo yemerewe gukora.',
        })
      }

      // ======================================
      // 5. VERIFY INVITATION DETAILS
      // ======================================

      if (
        !invitation.invitee_name ||
        !invitation.invitee_phone
      ) {
        throw new Error(
          'Invitation information is incomplete.'
        )
      }

      // This version creates accounts for new users.
      // Existing accounts must use a separate,
      // authenticated assignment workflow.
      const [existingPhone] = await connection.execute(
        `SELECT id
         FROM users
         WHERE phone = ?
         LIMIT 1`,
        [invitation.invitee_phone]
      )

      if (existingPhone.length > 0) {
        await connection.rollback()
        transactionStarted = false

        return res.status(409).json({
          success: false,
          message: 'Iyi telefone isanzwe ifite konti. Saba Super Admin kuguhuza na agency ukoresheje uburyo bwa existing user.',
        })
      }

      if (invitation.invitee_email) {
        const [existingEmail] = await connection.execute(
          `SELECT id
           FROM users
           WHERE email = ?
           LIMIT 1`,
          [invitation.invitee_email]
        )

        if (existingEmail.length > 0) {
          await connection.rollback()
          transactionStarted = false

          return res.status(409).json({
            success: false,
            message: 'Iyi email isanzwe ikoreshwa n’indi konti.',
          })
        }
      }

      // ======================================
      // 6. FIND AGENCY ADMIN ROLE
      // ======================================

      const [roles] = await connection.execute(
        `SELECT id
         FROM roles
         WHERE name = 'agency_admin'
         LIMIT 1`
      )

      if (roles.length === 0) {
        throw new Error('Agency Admin role not found.')
      }

      const roleId = roles[0].id

      // ======================================
      // 7. HASH NEW PASSWORD
      // ======================================

      const passwordHash = await hashPassword(password)

      // ======================================
      // 8. CREATE USER
      // ======================================

      const userId = randomUUID()

      await connection.execute(
        `INSERT INTO users (
          id,
          full_name,
          phone,
          email,
          password_hash,
          status
        ) VALUES (?, ?, ?, ?, ?, 'active')`,
        [
          userId,
          invitation.invitee_name,
          invitation.invitee_phone,
          invitation.invitee_email,
          passwordHash,
        ]
      )

      // ======================================
      // 9. ASSIGN AGENCY ADMIN ROLE
      // ======================================

      await connection.execute(
        `INSERT INTO user_roles (
          user_id,
          role_id,
          assigned_by
        ) VALUES (?, ?, ?)`,
        [
          userId,
          roleId,
          invitation.invited_by,
        ]
      )

      // ======================================
      // 10. ASSIGN USER TO AGENCY
      // ======================================

      await connection.execute(
        `INSERT INTO agency_admins (
          id,
          agency_id,
          user_id,
          assigned_by,
          is_active
        ) VALUES (?, ?, ?, ?, 1)`,
        [
          randomUUID(),
          invitation.agency_id,
          userId,
          invitation.invited_by,
        ]
      )

      // ======================================
      // 11. MARK INVITATION AS ACCEPTED
      // ======================================

      const [updateResult] = await connection.execute(
        `UPDATE admin_invitations
         SET
           status = 'accepted',
           accepted_user_id = ?,
           accepted_at = NOW()
         WHERE id = ?
           AND status = 'pending'
           AND expires_at > NOW()`,
        [
          userId,
          invitation.id,
        ]
      )

      if (updateResult.affectedRows !== 1) {
        throw new Error(
          'Invitation could not be accepted.'
        )
      }

      // ======================================
      // 12. COMMIT TRANSACTION
      // ======================================

      await connection.commit()
      transactionStarted = false

      return res.status(201).json({
        success: true,
        message: 'Konti ya Agency Admin yakozwe neza.',

        data: {
          user_id: userId,
          full_name: invitation.invitee_name,
          phone: invitation.invitee_phone,
          role: 'agency_admin',
          agency_id: invitation.agency_id,
          agency_name: invitation.agency_name,
          invitation_status: 'accepted',
        },
      })

    } catch (error) {
      if (connection && transactionStarted) {
        await connection.rollback()
        transactionStarted = false
      }

      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          success: false,
          message: 'Telefone cyangwa email isanzwe ikoreshwa.',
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
// GET /api/auth/me
// ==========================================

router.get('/me', async (req, res, next) => {
  try {
    const sessionToken = getSessionCookie(req)

    if (!sessionToken) {
      return res.status(401).json({
        success: false,
        message: 'Ntabwo winjiye muri GendaCom.',
      })
    }

    const sessionHash = hashToken(sessionToken)

    const [sessions] = await pool.execute(
      `SELECT
         s.id AS session_id,
         u.id,
         u.full_name,
         u.phone,
         u.email,
         u.status
       FROM user_sessions s
       INNER JOIN users u
         ON u.id = s.user_id
       WHERE s.refresh_token_hash = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > NOW()
         AND u.status = 'active'
       LIMIT 1`,
      [sessionHash]
    )

    if (sessions.length === 0) {
      clearSessionCookie(res)

      return res.status(401).json({
        success: false,
        message: 'Session yawe yararangiye. Ongera winjire.',
      })
    }

    const user = sessions[0]

    const roles = await getUserRoles(user.id)

    const role = getPrimaryRole(roles)

    if (!role) {
      await pool.execute(
        `UPDATE user_sessions
         SET revoked_at = NOW()
         WHERE id = ?`,
        [user.session_id]
      )

      clearSessionCookie(res)

      return res.status(403).json({
        success: false,
        message: 'Konti yawe nta ruhushya ifite.',
      })
    }

    let agencyId = null

    if (role === 'agency_admin') {
      const assignment = await getAgencyAssignment(user.id)

      if (!assignment) {
        await pool.execute(
          `UPDATE user_sessions
           SET revoked_at = NOW()
           WHERE id = ?`,
          [user.session_id]
        )

        clearSessionCookie(res)

        return res.status(403).json({
          success: false,
          message: 'Agency assignment yawe ntikora.',
        })
      }

      agencyId = assignment.agency_id
    }

    return res.json({
      success: true,

      user: {
        id: user.id,
        full_name: user.full_name,
        phone: user.phone,
        email: user.email,
        role,
        roles,
        agency_id: agencyId,
      },
    })

  } catch (error) {
    next(error)
  }
})

// ==========================================
// POST /api/auth/logout
// ==========================================

router.post('/logout', async (req, res, next) => {
  try {
    if (!requireTrustedOrigin(req, res)) {
      return
    }

    const sessionToken = getSessionCookie(req)

    if (sessionToken) {
      const sessionHash = hashToken(sessionToken)

      await pool.execute(
        `UPDATE user_sessions
         SET revoked_at = NOW()
         WHERE refresh_token_hash = ?
           AND revoked_at IS NULL`,
        [sessionHash]
      )
    }

    clearSessionCookie(res)

    return res.json({
      success: true,
      message: 'Wasohotse muri GendaCom neza.',
    })

  } catch (error) {
    next(error)
  }
})

export default router