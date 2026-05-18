import fs from 'fs/promises'
import path from 'path'

const DATA_DIR = process.env.DATA_DIR || '/data'
const METADATA_FILE = path.join(DATA_DIR, 'metadata.json')

export async function readMetadata() {
  try {
    const raw = await fs.readFile(METADATA_FILE, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

export async function writeMetadata(data) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.writeFile(METADATA_FILE, JSON.stringify(data, null, 2), 'utf-8')
}

export async function addEntry(ref, entry) {
  const metadata = await readMetadata()
  metadata[ref] = entry
  await writeMetadata(metadata)
}

export async function getEntry(ref) {
  const metadata = await readMetadata()
  return metadata[ref] || null
}
