import { useState, useRef, useCallback, useEffect } from 'react'
import Header from './components/Header'
import Toolbar from './components/Toolbar'
import PrintArea from './components/PrintArea'
import { CARD_SIZES, calculateGrid } from './utils/cardSizes'
import { uploadImage } from './utils/api'
import { exportToPDF } from './utils/pdfExport'
import './App.css'

// ── Notification helper ────────────────────────────────────────────────────
function Notification({ message, type }) {
  if (!message) return null
  return <div className={`notification notification--${type}`}>{message}</div>
}

// ── App ────────────────────────────────────────────────────────────────────
export default function App() {
  const [cardSizeKey, setCardSizeKey]   = useState('pokemon')
  const [cards, setCards]               = useState([])          // array of card objects
  const [uploadingSlots, setUploadingSlots] = useState(new Set())
  const [isExporting, setIsExporting]   = useState(false)
  const [notification, setNotification] = useState(null)        // { message, type }
  const [scale, setScale]               = useState(1)

  const printAreaRef  = useRef(null)
  const notifTimer    = useRef(null)
  const mainRef       = useRef(null)

  const cardSize = CARD_SIZES[cardSizeKey]
  const grid     = calculateGrid(cardSize)

  // ── Initialise / resize cards array when grid changes ──────────────────
  useEffect(() => {
    setCards(prev => {
      const next = Array.from({ length: grid.total }, (_, i) => prev[i] || null)
      return next
    })
  }, [grid.total])

  // ── Responsive scale: fit A4 width into the available main column ───────
  useEffect(() => {
    const A4_PX_W = 210 * (96 / 25.4) // ≈ 794

    const measure = () => {
      if (!mainRef.current) return
      const available = mainRef.current.clientWidth - 48 // 24px padding each side
      const next = Math.min(1, available / A4_PX_W)
      setScale(parseFloat(next.toFixed(4)))
    }

    measure()
    const ro = new ResizeObserver(measure)
    if (mainRef.current) ro.observe(mainRef.current)
    return () => ro.disconnect()
  }, [])

  // ── Notification ────────────────────────────────────────────────────────
  const notify = useCallback((message, type = 'info', duration = 3000) => {
    clearTimeout(notifTimer.current)
    setNotification({ message, type })
    notifTimer.current = setTimeout(() => setNotification(null), duration)
  }, [])

  // ── Upload handler ──────────────────────────────────────────────────────
  const handleUpload = useCallback(async (slotIndex, file) => {
    // Immediately show a local preview so the user sees something instantly
    const localUrl = URL.createObjectURL(file)
    setCards(prev => {
      const next = [...prev]
      next[slotIndex] = { localUrl, imageUrl: null, ref: null, filename: null }
      return next
    })

    setUploadingSlots(prev => new Set([...prev, slotIndex]))

    try {
      const result = await uploadImage(file)

      setCards(prev => {
        const next = [...prev]
        // Revoke the blob URL to free memory once we have the server URL
        if (next[slotIndex]?.localUrl) {
          URL.revokeObjectURL(next[slotIndex].localUrl)
        }
        next[slotIndex] = {
          localUrl: null,
          imageUrl: result.url,
          ref:      result.ref,
          filename: result.filename,
          expiresAt: result.expiresAt
        }
        return next
      })

      notify(`Card ${slotIndex + 1} uploaded ✓`, 'success')
    } catch (err) {
      console.error('[upload] Failed:', err)
      // Keep the local preview so the user still sees it,
      // but mark it as unsynced
      setCards(prev => {
        const next = [...prev]
        if (next[slotIndex]) {
          next[slotIndex] = { ...next[slotIndex], uploadError: err.message }
        }
        return next
      })
      notify(`Upload failed: ${err.message}`, 'error', 5000)
    } finally {
      setUploadingSlots(prev => {
        const next = new Set(prev)
        next.delete(slotIndex)
        return next
      })
    }
  }, [notify])

  // ── Clear a card slot ───────────────────────────────────────────────────
  const handleClear = useCallback((slotIndex) => {
    setCards(prev => {
      const next = [...prev]
      if (next[slotIndex]?.localUrl) {
        URL.revokeObjectURL(next[slotIndex].localUrl)
      }
      next[slotIndex] = null
      return next
    })
  }, [])

  // ── Clear all slots ─────────────────────────────────────────────────────
  const handleClearAll = useCallback(() => {
    setCards(prev => {
      prev.forEach(c => { if (c?.localUrl) URL.revokeObjectURL(c.localUrl) })
      return Array(grid.total).fill(null)
    })
    notify('All cards cleared', 'info')
  }, [grid.total, notify])

  // ── Card size switch ────────────────────────────────────────────────────
  const handleSizeChange = useCallback((newKey) => {
    if (newKey === cardSizeKey) return
    const newGrid = calculateGrid(CARD_SIZES[newKey])
    setCardSizeKey(newKey)
    // Preserve cards that still fit; trim or expand
    setCards(prev => Array.from({ length: newGrid.total }, (_, i) => prev[i] || null))
    notify(`Switched to ${CARD_SIZES[newKey].name}`, 'info')
  }, [cardSizeKey, notify])

  // ── Save JSON ───────────────────────────────────────────────────────────
  const handleSaveJSON = useCallback(() => {
    const filled = cards.filter(c => c?.ref || c?.localUrl)
    if (filled.length === 0) {
      notify('Add at least one card before saving', 'error')
      return
    }

    const payload = {
      version:     '1.0.0',
      savedAt:     new Date().toISOString(),
      cardSizeKey,
      cardSize: {
        id:     cardSize.id,
        name:   cardSize.name,
        width:  cardSize.width,
        height: cardSize.height
      },
      grid: {
        cols:  grid.cols,
        rows:  grid.rows,
        total: grid.total
      },
      cards: cards.map((card, i) => {
        if (!card) return { slot: i, empty: true }
        return {
          slot:     i,
          ref:      card.ref      || null,
          filename: card.filename || null,
          imageUrl: card.imageUrl || null,  // server URL (needs ref to reconstruct)
          expiresAt: card.expiresAt || null,
          // localUrl is a blob — not serialisable, omit it
          empty: false
        }
      })
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `proxyforge-template-${cardSizeKey}-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)

    notify(`Template saved (${filled.length} cards)`, 'success')
  }, [cards, cardSize, cardSizeKey, grid, notify])

  // ── Load JSON ───────────────────────────────────────────────────────────
  const handleLoadJSON = useCallback(async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const payload = JSON.parse(text)

      if (!payload.cardSizeKey || !CARD_SIZES[payload.cardSizeKey]) {
        throw new Error('Invalid template file — unknown card size')
      }
      if (!Array.isArray(payload.cards)) {
        throw new Error('Invalid template file — missing cards array')
      }

      // Switch to the saved card size
      const newGrid = calculateGrid(CARD_SIZES[payload.cardSizeKey])
      setCardSizeKey(payload.cardSizeKey)

      // Reconstruct cards array — server images referenced by URL/ref
      const newCards = Array.from({ length: newGrid.total }, (_, i) => {
        const saved = payload.cards.find(c => c.slot === i)
        if (!saved || saved.empty) return null
        return {
          ref:       saved.ref      || null,
          filename:  saved.filename || null,
          imageUrl:  saved.imageUrl || null,
          expiresAt: saved.expiresAt || null,
          localUrl:  null
        }
      })

      setCards(newCards)

      const filled = newCards.filter(Boolean).length
      notify(`Template loaded — ${filled} cards restored`, 'success')
    } catch (err) {
      console.error('[load]', err)
      notify(`Load failed: ${err.message}`, 'error', 5000)
    }

    // Reset the file input
    e.target.value = ''
  }, [notify])

  // ── Print ───────────────────────────────────────────────────────────────
  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  // ── Export PDF ──────────────────────────────────────────────────────────
  const handleExportPDF = useCallback(async () => {
    setIsExporting(true)
    notify('Generating PDF — please wait…', 'info', 15000)
    try {
      const placed = await exportToPDF(cards, cardSize, grid)
      notify(`PDF exported with ${placed} cards ✓`, 'success')
    } catch (err) {
      console.error('[pdf]', err)
      notify(`PDF export failed: ${err.message}`, 'error', 5000)
    } finally {
      setIsExporting(false)
    }
  }, [cards, cardSize, grid, notify])

  // ── Render ──────────────────────────────────────────────────────────────
  const filledCount = cards.filter(c => c?.imageUrl || c?.localUrl).length

  return (
    <div className="app">
      <Header
        filledCount={filledCount}
        totalCount={grid.total}
        cardSizeKey={cardSizeKey}
      />

      <Toolbar
        cardSizeKey={cardSizeKey}
        onSizeChange={handleSizeChange}
        onSaveJSON={handleSaveJSON}
        onLoadJSON={handleLoadJSON}
        onPrint={handlePrint}
        onExportPDF={handleExportPDF}
        onClearAll={handleClearAll}
        cards={cards}
        grid={grid}
        isExporting={isExporting}
      />

      <main ref={mainRef} className="app__main">
        <PrintArea
          ref={printAreaRef}
          cards={cards}
          cardSize={cardSize}
          grid={grid}
          uploadingSlots={uploadingSlots}
          onUpload={handleUpload}
          onClear={handleClear}
          scale={scale}
        />
      </main>

      <Notification
        message={notification?.message}
        type={notification?.type || 'info'}
      />
    </div>
  )
}
