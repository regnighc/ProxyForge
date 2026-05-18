import jsPDF from 'jspdf'
import { A4 } from './cardSizes.js'

/**
 * Load an image URL into a canvas and return a JPEG data URL at full resolution.
 * Uses crossOrigin=anonymous so server images (with CORS headers) are readable.
 */
function loadImageDataURL(url) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width  = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      // Quality 1.0 — lossless for already-compressed images
      resolve(canvas.toDataURL('image/jpeg', 1.0))
    }

    img.onerror = () => reject(new Error(`Could not load image: ${url}`))

    // Force cache-bypass for blob URLs (no cache needed for local blobs)
    img.src = url.startsWith('blob:') ? url : url + (url.includes('?') ? '&' : '?') + `_t=${Date.now()}`
  })
}

/**
 * Export the current template to a PDF file.
 *
 * @param {Array}  cards     - Array of card objects { imageUrl, localUrl, ... }
 * @param {Object} cardSize  - { width, height } in mm
 * @param {Object} grid      - { cols, rows, total, offsetX, offsetY }
 */
export async function exportToPDF(cards, cardSize, grid) {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true
  })

  // White background
  pdf.setFillColor(255, 255, 255)
  pdf.rect(0, 0, A4.width, A4.height, 'F')

  let placed = 0

  for (let i = 0; i < grid.total; i++) {
    const card = cards[i]
    const imageUrl = card?.imageUrl || card?.localUrl
    if (!imageUrl) continue

    const col = i % grid.cols
    const row = Math.floor(i / grid.cols)
    const x = grid.offsetX + col * cardSize.width   // mm from left
    const y = grid.offsetY + row * cardSize.height  // mm from top

    try {
      const dataUrl = await loadImageDataURL(imageUrl)

      // Detect format from data URL header
      const format = dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG'

      pdf.addImage(
        dataUrl,
        format,
        x,
        y,
        cardSize.width,
        cardSize.height,
        `card_${i}`,     // alias — prevents duplicate embedding
        'NONE'           // no additional compression (image is already compressed)
      )
      placed++
    } catch (err) {
      console.warn(`[pdf] Skipping card ${i + 1}:`, err.message)
      // Draw a placeholder rectangle for empty / failed slots
      pdf.setDrawColor(200, 200, 200)
      pdf.setLineWidth(0.2)
      pdf.rect(x, y, cardSize.width, cardSize.height)
    }
  }

  if (placed === 0) {
    throw new Error('No cards to export — please add at least one image.')
  }

  const date = new Date().toISOString().split('T')[0]
  pdf.save(`proxy-cards-${date}.pdf`)

  return placed
}
