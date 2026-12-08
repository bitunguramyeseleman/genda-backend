
import 'dotenv/config'
import tripsRouter from './routes/trips.routes.js'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'

import pool from './config/database.js'
import stationsRouter from './routes/stations.routes.js'

const app = express()

app.disable('x-powered-by')

// Security headers
app.use(helmet())

// Frontend access
app.use(
  cors({
    origin:
      process.env.FRONTEND_URL ||
      'http://localhost:5173',
  })
)

// JSON body parser
app.use(
  express.json({
    limit: '20kb',
  })
)

// Health check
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

// Stations routes
app.use('/api/stations', stationsRouter)
app.use('/api/trips', tripsRouter)
// 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Aderesi wasabye ntiyabonetse.',
  })
})

// Global error handling
app.use((error, req, res, next) => {
  console.error('Server error:', error)

  res.status(500).json({
    success: false,
    message: 'Habaye ikibazo kuri seriveri.',
  })
})

// Start server
const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  try {
    await pool.query('SELECT 1')

    app.listen(PORT, () => {
      console.log('--------------------------------')
      console.log('GendaCom Backend irakora!')
      console.log(`Server: http://localhost:${PORT}`)
      console.log('Database: gendacom')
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
