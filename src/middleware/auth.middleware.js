import { createHash } from 'node:crypto'
import pool from '../config/database.js'

const COOKIE_NAME = 'genda_session'

const isProduction = process.env.NODE_ENV === 'production'

const FRONTEND_ORIGIN = new URL(
  process.env.FRONTEND_URL || 'http://localhost:5173'
).origin

// ==========================================
// HASH SESSION TOKEN
// ==========================================

function hashToken(token) {
  return createHash('sha256')
    .update(token)
    .digest('hex')
}

// ==========================================
// READ SESSION COOKIE
// ==========================================

function getSessionCookie(req) {
  const cookieHeader = req.headers.cookie

  if (!cookieHeader) return null

  const cookies = cookieHeader.split(';')

  for (const cookie of cookies) {
    const separator = cookie.indexOf('=')

    if (separator === -1) continue

    const name = cookie.slice(0, separator).trim()
    const value = cookie.slice(separator + 1).trim()

    if (name === COOKIE_NAME) {
      if (!/^[A-Za-z0-9_-]{64}$/.test(value)) {
        return null
      }

      return value
    }
  }

  return null
}

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

export async function requireAuth(req, res, next) {
  try {
    const sessionToken = getSessionCookie(req)

    if (!sessionToken) {
      return res.status(401).json({
        success: false,
        message: 'Ugomba kubanza kwinjira muri GendaCom.',
        code: 'AUTH_REQUIRED',
      })
    }

    const sessionHash = hashToken(sessionToken)

    // Verify session and account status
    const [sessions] = await pool.execute(
      `SELECT
         s.id AS session_id,
         s.user_id,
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
      res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        secure: isProduction,
        sameSite: 'lax',
        path: '/',
      })

      return res.status(401).json({
        success: false,
        message: 'Session yawe yarangiye. Ongera winjire.',
        code: 'SESSION_EXPIRED',
      })
    }

    const session = sessions[0]

    // ======================================
    // LOAD CURRENT ROLES FROM DATABASE
    // ======================================

    const [roleRows] = await pool.execute(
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
      [session.user_id]
    )

    const roles = roleRows.map((row) => row.name)

    if (roles.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Konti yawe nta ruhushya ifite.',
        code: 'NO_ROLE_ASSIGNED',
      })
    }

    const rolePriority = [
      'super_admin',
      'agency_admin',
      'passenger',
    ]

    const role =
      rolePriority.find((item) => roles.includes(item)) || null

    if (!role) {
      return res.status(403).json({
        success: false,
        message: 'Role yawe ntiyemewe.',
        code: 'INVALID_ROLE',
      })
    }

    // ======================================
    // VERIFY AGENCY ADMIN ASSIGNMENT
    // ======================================

    let agencyId = null

    if (roles.includes('agency_admin')) {
      const [assignments] = await pool.execute(
        `SELECT aa.agency_id
         FROM agency_admins aa
         INNER JOIN agencies a
           ON a.id = aa.agency_id
         WHERE aa.user_id = ?
           AND aa.is_active = 1
           AND a.status = 'approved'
         LIMIT 1`,
        [session.user_id]
      )

      if (assignments.length > 0) {
        agencyId = assignments[0].agency_id
      } else if (role === 'agency_admin') {
        return res.status(403).json({
          success: false,
          message: 'Nta agency yemewe yashinzwe gucunga.',
          code: 'AGENCY_ASSIGNMENT_REQUIRED',
        })
      }
    }

    // ======================================
    // ATTACH VERIFIED USER TO REQUEST
    // ======================================

    req.auth = {
      userId: session.user_id,
      sessionId: session.session_id,

      fullName: session.full_name,
      phone: session.phone,
      email: session.email,

      roles,
      role,
      agencyId,
    }

    next()

  } catch (error) {
    next(error)
  }
}

// ==========================================
// ROLE AUTHORIZATION MIDDLEWARE
// ==========================================

export function requireRole(...allowedRoles) {
  return function (req, res, next) {
    if (!req.auth) {
      return res.status(401).json({
        success: false,
        message: 'Ugomba kubanza kwinjira.',
        code: 'AUTH_REQUIRED',
      })
    }

    const hasPermission = allowedRoles.some(
      (role) => req.auth.roles.includes(role)
    )

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Ntabwo wemerewe gukora iki gikorwa.',
        code: 'INSUFFICIENT_PERMISSION',
      })
    }

    // Agency Admin must have an approved assignment
    if (
      allowedRoles.includes('agency_admin') &&
      req.auth.roles.includes('agency_admin') &&
      req.auth.role === 'agency_admin' &&
      !req.auth.agencyId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Nta agency yashinzwe gucunga.',
        code: 'AGENCY_ASSIGNMENT_REQUIRED',
      })
    }

    next()
  }
}

// ==========================================
// TRUSTED ORIGIN CHECK
// ==========================================

export function requireTrustedOrigin(req, res, next) {
  const origin = req.get('origin')

  // Browser requests must originate from our frontend.
  if (!origin && isProduction) {
    return res.status(403).json({
      success: false,
      message: 'Request origin ntiyemewe.',
      code: 'ORIGIN_REQUIRED',
    })
  }

  // Development allows requests without Origin
  // for local API testing.
  if (!origin && !isProduction) {
    return next()
  }

  if (origin !== FRONTEND_ORIGIN) {
    return res.status(403).json({
      success: false,
      message: 'Request origin ntiyemewe.',
      code: 'UNTRUSTED_ORIGIN',
    })
  }

  next()
}