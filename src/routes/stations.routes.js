import { Router } from 'express'
import { randomUUID } from 'node:crypto'

import pool from '../config/database.js'
import {
  requireAuth,
  requireRole,
  requireTrustedOrigin,
} from '../middleware/auth.middleware.js'

const router = Router()

// ==========================================
// SUPER ADMIN - CENTRAL STATIONS MANAGEMENT
// ==========================================

function readStationPayload(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const city = typeof body.city === 'string' ? body.city.trim() : ''
  const district = typeof body.district === 'string' ? body.district.trim() : ''
  const country = typeof body.country === 'string' && body.country.trim()
    ? body.country.trim()
    : 'Rwanda'
  const address = typeof body.address === 'string' ? body.address.trim() : ''

  if (!name || name.length > 150) {
    return { error: 'Izina rya station rirakenewe kandi ntirigomba kurenza inyuguti 150.' }
  }

  if (!city || city.length > 100) {
    return { error: 'Umujyi station iherereyemo urakenewe kandi nturenge inyuguti 100.' }
  }

  if (district.length > 100 || country.length > 100 || address.length > 255) {
    return { error: 'Hari amakuru arenze uburebure bwemewe.' }
  }

  function parseCoordinate(value, min, max, label) {
    if (value === '' || value === null || value === undefined) {
      return { value: null }
    }

    const number = Number(value)

    if (!Number.isFinite(number) || number < min || number > max) {
      return { error: `${label} si umubare wemewe.` }
    }

    return { value: number }
  }

  const latitude = parseCoordinate(body.latitude, -90, 90, 'Latitude')
  const longitude = parseCoordinate(body.longitude, -180, 180, 'Longitude')

  if (latitude.error) return { error: latitude.error }
  if (longitude.error) return { error: longitude.error }

  if ((latitude.value === null) !== (longitude.value === null)) {
    return { error: 'Shyiramo Latitude na Longitude byombi, cyangwa ubireke byombi.' }
  }

  return {
    value: {
      name,
      city,
      district: district || null,
      country,
      address: address || null,
      latitude: latitude.value,
      longitude: longitude.value,
    },
  }
}

async function findDuplicateStation({ name, city, country, excludeId = null }) {
  const sql = excludeId
    ? `SELECT id
       FROM stations
       WHERE name = ?
         AND city = ?
         AND country = ?
         AND id <> ?
       LIMIT 1`
    : `SELECT id
       FROM stations
       WHERE name = ?
         AND city = ?
         AND country = ?
       LIMIT 1`

  const params = excludeId
    ? [name, city, country, excludeId]
    : [name, city, country]

  const [rows] = await pool.execute(sql, params)
  return rows[0] || null
}

// GET /api/stations/manage
// Super Admin only: return active and inactive stations.
router.get(
  '/manage',
  requireAuth,
  requireRole('super_admin'),
  async (req, res, next) => {
    try {
      const [stations] = await pool.execute(
        `SELECT
           id,
           name,
           city,
           district,
           country,
           address,
           latitude,
           longitude,
           is_active,
           created_at,
           updated_at
         FROM stations
         ORDER BY city ASC, name ASC
         LIMIT 1000`
      )

      return res.json({
        success: true,
        count: stations.length,
        data: stations,
      })
    } catch (error) {
      return next(error)
    }
  }
)

// POST /api/stations/manage
// Super Admin only: create a central station.
router.post(
  '/manage',
  requireAuth,
  requireRole('super_admin'),
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const parsed = readStationPayload(req.body)

      if (parsed.error) {
        return res.status(400).json({
          success: false,
          message: parsed.error,
        })
      }

      const station = parsed.value
      const duplicate = await findDuplicateStation(station)

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'Iyi station isanzwe muri database muri uyu mujyi.',
          code: 'STATION_ALREADY_EXISTS',
        })
      }

      const id = randomUUID()

      await pool.execute(
        `INSERT INTO stations (
           id,
           name,
           city,
           district,
           country,
           address,
           latitude,
           longitude,
           is_active
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          id,
          station.name,
          station.city,
          station.district,
          station.country,
          station.address,
          station.latitude,
          station.longitude,
        ]
      )

      const [rows] = await pool.execute(
        `SELECT
           id, name, city, district, country, address,
           latitude, longitude, is_active, created_at, updated_at
         FROM stations
         WHERE id = ?
         LIMIT 1`,
        [id]
      )

      return res.status(201).json({
        success: true,
        message: 'Station yongewemo neza.',
        data: rows[0],
      })
    } catch (error) {
      return next(error)
    }
  }
)

// PATCH /api/stations/manage/:stationId
// Super Admin only: update station details.
router.patch(
  '/manage/:stationId',
  requireAuth,
  requireRole('super_admin'),
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const { stationId } = req.params

      if (!/^[0-9a-f-]{36}$/i.test(stationId)) {
        return res.status(400).json({
          success: false,
          message: 'Station ID ntiyemewe.',
        })
      }

      const parsed = readStationPayload(req.body)

      if (parsed.error) {
        return res.status(400).json({
          success: false,
          message: parsed.error,
        })
      }

      const station = parsed.value
      const duplicate = await findDuplicateStation({
        ...station,
        excludeId: stationId,
      })

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'Hari indi station ifite iri zina muri uyu mujyi.',
          code: 'STATION_ALREADY_EXISTS',
        })
      }

      const [result] = await pool.execute(
        `UPDATE stations
         SET name = ?,
             city = ?,
             district = ?,
             country = ?,
             address = ?,
             latitude = ?,
             longitude = ?
         WHERE id = ?`,
        [
          station.name,
          station.city,
          station.district,
          station.country,
          station.address,
          station.latitude,
          station.longitude,
          stationId,
        ]
      )

      if (result.affectedRows === 0) {
        const [existing] = await pool.execute(
          'SELECT id FROM stations WHERE id = ? LIMIT 1',
          [stationId]
        )

        if (existing.length === 0) {
          return res.status(404).json({
            success: false,
            message: 'Station wasabye ntabwo ibonetse.',
          })
        }
      }

      const [rows] = await pool.execute(
        `SELECT
           id, name, city, district, country, address,
           latitude, longitude, is_active, created_at, updated_at
         FROM stations
         WHERE id = ?
         LIMIT 1`,
        [stationId]
      )

      return res.json({
        success: true,
        message: 'Amakuru ya station yahinduwe neza.',
        data: rows[0],
      })
    } catch (error) {
      return next(error)
    }
  }
)

// PATCH /api/stations/manage/:stationId/status
// Deactivate instead of deleting stations referenced by route history.
router.patch(
  '/manage/:stationId/status',
  requireAuth,
  requireRole('super_admin'),
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const { stationId } = req.params
      const rawStatus = req.body?.is_active

      if (!/^[0-9a-f-]{36}$/i.test(stationId)) {
        return res.status(400).json({
          success: false,
          message: 'Station ID ntiyemewe.',
        })
      }

      const isActive = rawStatus === true || rawStatus === 1 || rawStatus === '1'
        ? 1
        : rawStatus === false || rawStatus === 0 || rawStatus === '0'
          ? 0
          : null

      if (isActive === null) {
        return res.status(400).json({
          success: false,
          message: 'Hitamo niba station ikora cyangwa idakora.',
        })
      }

      const [result] = await pool.execute(
        'UPDATE stations SET is_active = ? WHERE id = ?',
        [isActive, stationId]
      )

      const [rows] = await pool.execute(
        `SELECT
           id, name, city, district, country, address,
           latitude, longitude, is_active, created_at, updated_at
         FROM stations
         WHERE id = ?
         LIMIT 1`,
        [stationId]
      )

      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Station wasabye ntabwo ibonetse.',
        })
      }

      return res.json({
        success: true,
        message: isActive
          ? 'Station yongeye gukora.'
          : 'Station yahagaritswe ariko ntiyasibwe muri database.',
        data: rows[0],
        changed: result.affectedRows > 0,
      })
    } catch (error) {
      return next(error)
    }
  }
)

// ==========================================
// PUBLIC / AUTHENTICATED APP STATION SEARCH
// GET /api/stations
// Active stations only, used by passengers and agency route forms.
// ==========================================

router.get('/', async (req, res, next) => {
  try {
    const search =
      typeof req.query.search === 'string'
        ? req.query.search.trim().slice(0, 80)
        : ''

    const searchPattern = `%${search}%`

    const sql = `
      SELECT
        id,
        name,
        city,
        district,
        country,
        address,
        latitude,
        longitude
      FROM stations
      WHERE is_active = 1
        AND (
          ? = ''
          OR name LIKE ?
          OR city LIKE ?
          OR COALESCE(district, '') LIKE ?
        )
      ORDER BY city ASC, name ASC
      LIMIT 100
    `

    const [stations] = await pool.execute(sql, [
      search,
      searchPattern,
      searchPattern,
      searchPattern,
    ])

    return res.json({
      success: true,
      count: stations.length,
      data: stations,
    })
  } catch (error) {
    return next(error)
  }
})

export default router
