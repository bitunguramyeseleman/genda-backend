
import 'dotenv/config'

import express from 'express'
import cors from 'cors'
import helmet from 'helmet'

import pool from './config/database.js'

import stationsRouter from './routes/stations.routes.js'
import tripsRouter from './routes/trips.routes.js'
import authRouter from './routes/auth.routes.js'
import adminRouter from './routes/admin.routes.js'
import agencyRouter from './routes/agency.routes.js'
import agencyBusesRouter from './routes/agency-buses.routes.js'

const app = express()

app.disable('x-powered-by')

// ========================================
// SECURITY HEADERS
// ========================================

app.use(helmet())

// ========================================
// CORS CONFIGURATION
// ========================================

app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ||
      'http://localhost:5173',

    credentials: true,

    methods: [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
    ],
  })
)

// ========================================
// JSON BODY PARSER
// ========================================

app.use(
  express.json({
    limit: '20kb',
  })
)

// ========================================
// HEALTH CHECK
// ========================================

app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1')

    res.json({
      success: true,
      message: 'GendaCom API irakora.',
      database: 'connected',
    })

  } catch (error) {
    next(error)
  }
})

// ========================================
// API ROUTES
// ========================================

app.use('/api/auth', authRouter)

app.use('/api/stations', stationsRouter)

app.use('/api/trips', tripsRouter)

// Protected Super Admin API
app.use('/api/admin', adminRouter)

// Agency Dashboard API
app.use('/api/agency', agencyRouter)

// Agency Buses and Seats API
app.use('/api/agency/buses', agencyBusesRouter)

// ========================================
// 404 HANDLER
// ========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Aderesi wasabye ntiyabonetse.',
  })
})

// ========================================
// GLOBAL ERROR HANDLER
// ========================================

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error)
  }

  console.error('Server error:', error)

  res.status(500).json({
    success: false,
    message: 'Habaye ikibazo kuri seriveri.',
  })
})

// ========================================
// START SERVER
// ========================================

const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  try {
    await pool.query('SELECT 1')

    app.listen(PORT, () => {
      console.log('--------------------------------')
      console.log('GendaCom Backend irakora!')
      console.log(`Server: http://localhost:${PORT}`)
      console.log('Database: connected')
      console.log('Authentication: enabled')
      console.log('Admin API: registered')
      console.log('Agency API: registered')
      console.log('Agency Buses API: registered')
      console.log('--------------------------------')
    })

  } catch (error) {
    console.error(
      'Database connection failed:',
      error.message
    )

    process.exit(1)
  }
}

startServer()
