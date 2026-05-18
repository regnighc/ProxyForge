// ── Physical card dimensions (millimetres) ─────────────────────────────────
// Standard playing card: 63 × 88 mm  (2.48" × 3.46")
// MTG is specified as 63.5 × 88.9 mm (2.5" × 3.5") — slightly different
// A4 paper: 210 × 297 mm

export const A4 = { width: 210, height: 297 } // mm

/** Pixels per millimetre at 96 dpi (CSS reference pixels) */
export const MM_TO_PX = 96 / 25.4 // ≈ 3.7795

export const CARD_SIZES = {
  pokemon: {
    id: 'pokemon',
    name: 'Pokémon TCG',
    shortName: 'Pokémon',
    width: 63,         // mm
    height: 88,        // mm
    borderRadiusMm: 3.5,
    accentColor: '#FFCB05',
    description: '63 × 88 mm',
    icon: '⚡'
  },
  mtg: {
    id: 'mtg',
    name: 'Magic: The Gathering',
    shortName: 'MTG',
    width: 63.5,       // mm — 2.5 inches exactly
    height: 88.9,      // mm — 3.5 inches exactly
    borderRadiusMm: 3,
    accentColor: '#b5651d',
    description: '63.5 × 88.9 mm',
    icon: '🔮'
  },
  lorcana: {
    id: 'lorcana',
    name: 'Disney Lorcana',
    shortName: 'Lorcana',
    width: 63,         // mm
    height: 88,        // mm
    borderRadiusMm: 4,
    accentColor: '#2255cc',
    description: '63 × 88 mm',
    icon: '✨'
  }
}

/**
 * Calculate how many cards fit on A4, and the centering offsets.
 * Cards are arranged with zero gap for easy cutting.
 */
export function calculateGrid(cardSize) {
  const cols = Math.floor(A4.width  / cardSize.width)
  const rows = Math.floor(A4.height / cardSize.height)
  const total = cols * rows
  const usedW  = cols * cardSize.width
  const usedH  = rows * cardSize.height
  const offsetX = (A4.width  - usedW) / 2   // mm
  const offsetY = (A4.height - usedH) / 2   // mm
  return { cols, rows, total, usedW, usedH, offsetX, offsetY }
}

/** Convert mm value to CSS pixels */
export function mmToPx(mm) {
  return mm * MM_TO_PX
}
