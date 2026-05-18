import cron from 'node-cron'
import fs from 'fs/promises'
import path from 'path'
import { readMetadata, writeMetadata } from './metadata.js'

const DATA_DIR = process.env.DATA_DIR || '/data'
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
const RETENTION_DAYS = 90

export async function runCleanup() {
  console.log(`[cleanup] Running — checking for images older than ${RETENTION_DAYS} days...`)
  try {
    const metadata = await readMetadata()
    const now = new Date()
    let removed = 0
    let errors = 0

    for (const [ref, entry] of Object.entries(metadata)) {
      if (new Date(entry.expiresAt) < now) {
        const dir = path.join(UPLOAD_DIR, ref)
        try {
          await fs.rm(dir, { recursive: true, force: true })
          delete metadata[ref]
          removed++
          console.log(`[cleanup] Removed expired image: ${ref} (expired ${entry.expiresAt})`)
        } catch (err) {
          errors++
          console.error(`[cleanup] Failed to remove ${ref}:`, err.message)
        }
      }
    }

    await writeMetadata(metadata)
    console.log(`[cleanup] Done — removed ${removed} images, ${errors} errors.`)
  } catch (err) {
    console.error('[cleanup] Job failed:', err.message)
  }
}

export function startCleanupJob() {
  // Run daily at 03:00 server time
  cron.schedule('0 3 * * *', () => runCleanup())
  console.log('[cleanup] Scheduled daily at 03:00')
  // Run once on startup to catch any missed cleanups
  runCleanup()
}
