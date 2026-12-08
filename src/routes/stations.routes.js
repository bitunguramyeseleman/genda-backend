
import { Router } from 'express'
import pool from '../config/database.js'

const router = Router()

// GET /api/stations
// Kureba gare zose cyangwa gushaka gare runaka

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

    res.json({
      success: true,
      count: stations.length,
      data: stations,
    })

  } catch (error) {
    next(error)
  }
})

export default router
