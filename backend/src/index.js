import express from 'express'
import cors from 'cors'
import path from 'path'
import { mkdirSync } from 'fs'
import imagesRouter from './routes/images.js'
import { startCleanupJob } from './utils/cleanup.js'

const DATA_DIR = process.env.DATA_DIR || '/data'
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
const PORT = parseInt(process.env.PORT || '3001', 10)

// Ensure data dirs exist before anything else
mkdirSync(UPLOAD_DIR, { recursive: true })

const app = express()

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}))
app.use(express.json())

// ── Static: serve uploaded images with cross-origin headers ────────────────
app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
  next()
}, express.static(UPLOAD_DIR))

// ── API Routes ─────────────────────────────────────────────────────────────
app.use('/api/images', imagesRouter)

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    dataDir: DATA_DIR
  })
})

// ── 404 fallback ───────────────────────────────────────────────────────────
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' })
})

// ── Error handler ──────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[error]', err.message)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File too large (max 50 MB)' })
  }
  res.status(500).json({ error: err.message || 'Internal server error' })
})

// ── Start ──────────────────────────────────────────────────────────────────
startCleanupJob()

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[server] Card Proxy API running on port ${PORT}`)
  console.log(`[server] Data directory: ${DATA_DIR}`)
})
