import express from 'express'
import multer from 'multer'
import path from 'path'
import { mkdirSync } from 'fs'
import { v4 as uuidv4 } from 'uuid'
import { addEntry, getEntry, readMetadata, writeMetadata } from '../utils/metadata.js'
import fs from 'fs/promises'

const router = express.Router()
const DATA_DIR = process.env.DATA_DIR || '/data'
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
const RETENTION_DAYS = 90
const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50 MB

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
])

// Ensure base upload directory exists
mkdirSync(UPLOAD_DIR, { recursive: true })

// Multer storage — each upload gets its own UUID-named directory
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // ref is set by the middleware that runs before multer
    const dir = path.join(UPLOAD_DIR, req.imageRef)
    mkdirSync(dir, { recursive: true })
    cb(null, dir)
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg'
    const base = path.basename(file.originalname, ext)
      .replace(/[^a-z0-9_-]/gi, '_')
      .substring(0, 60)
    cb(null, `${base}${ext}`)
  }
})

const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES.has(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}`), false)
  }
}

const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_FILE_SIZE } })

// Middleware to assign a UUID before multer processes the file
const assignRef = (req, res, next) => {
  req.imageRef = uuidv4()
  next()
}

// POST /api/images/upload
router.post('/upload', assignRef, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' })
    }

    const ref = req.imageRef
    const filename = req.file.filename
    const now = new Date()
    const expiresAt = new Date(now)
    expiresAt.setDate(expiresAt.getDate() + RETENTION_DAYS)

    const entry = {
      ref,
      filename,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      uploadedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString()
    }

    await addEntry(ref, entry)

    return res.status(201).json({
      ref,
      filename,
      url: `/uploads/${ref}/${filename}`,
      uploadedAt: entry.uploadedAt,
      expiresAt: entry.expiresAt,
      size: entry.size
    })
  } catch (err) {
    console.error('[upload] Error:', err.message)
    return res.status(500).json({ error: 'Upload failed. Please try again.' })
  }
})

// GET /api/images/:ref — check if an image reference is still valid
router.get('/:ref', async (req, res) => {
  try {
    const entry = await getEntry(req.params.ref)
    if (!entry) {
      return res.status(404).json({ error: 'Image reference not found or expired' })
    }
    // Check expiry
    if (new Date(entry.expiresAt) < new Date()) {
      return res.status(410).json({ error: 'Image has expired' })
    }
    return res.json({
      ref: entry.ref,
      filename: entry.filename,
      url: `/uploads/${entry.ref}/${entry.filename}`,
      uploadedAt: entry.uploadedAt,
      expiresAt: entry.expiresAt,
      size: entry.size
    })
  } catch (err) {
    return res.status(500).json({ error: 'Failed to retrieve image info' })
  }
})

// DELETE /api/images/:ref
router.delete('/:ref', async (req, res) => {
  try {
    const entry = await getEntry(req.params.ref)
    if (!entry) {
      return res.status(404).json({ error: 'Image not found' })
    }

    const dir = path.join(UPLOAD_DIR, req.params.ref)
    await fs.rm(dir, { recursive: true, force: true })

    const metadata = await readMetadata()
    delete metadata[req.params.ref]

    const { writeMetadata: wm } = await import('../utils/metadata.js')
    await wm(metadata)

    return res.json({ message: 'Image deleted' })
  } catch (err) {
    return res.status(500).json({ error: 'Delete failed' })
  }
})

// GET /api/images — list all image refs (summary)
router.get('/', async (req, res) => {
  try {
    const metadata = await readMetadata()
    const now = new Date()
    const entries = Object.values(metadata)
      .filter(e => new Date(e.expiresAt) > now)
      .map(e => ({
        ref: e.ref,
        filename: e.filename,
        uploadedAt: e.uploadedAt,
        expiresAt: e.expiresAt,
        size: e.size
      }))
    return res.json({ count: entries.length, entries })
  } catch (err) {
    return res.status(500).json({ error: 'Failed to list images' })
  }
})

export default router
