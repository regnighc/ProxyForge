const BASE = '/api'

/**
 * Upload an image file to the server.
 * Returns { ref, filename, url, uploadedAt, expiresAt, size }
 */
export async function uploadImage(file) {
  const form = new FormData()
  form.append('image', file)

  const res = await fetch(`${BASE}/images/upload`, {
    method: 'POST',
    body: form
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `Upload failed (${res.status})`)
  }

  return res.json()
}

/**
 * Check that an image reference is still valid (not expired).
 * Returns the entry or throws if not found / expired.
 */
export async function checkImageRef(ref) {
  const res = await fetch(`${BASE}/images/${ref}`)
  if (!res.ok) {
    throw new Error(`Image reference invalid or expired: ${ref}`)
  }
  return res.json()
}
