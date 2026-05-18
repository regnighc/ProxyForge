import { forwardRef } from 'react'
import CardSlot from './CardSlot'
import { mmToPx } from '../utils/cardSizes'
import './PrintArea.css'

/**
 * PrintArea renders the A4 page with the card grid.
 * It is forwarded a ref so App can read it for printing.
 *
 * The outer wrapper scales the fixed-pixel A4 canvas to fit the
 * available screen space using CSS transform — this never changes
 * the actual pixel dimensions used by the cards, so export sizing
 * is always correct.
 */
const PrintArea = forwardRef(function PrintArea(
  { cards, cardSize, grid, uploadingSlots, onUpload, onClear, scale },
  ref
) {
  const a4W = mmToPx(210)   // ≈ 794px
  const a4H = mmToPx(297)   // ≈ 1123px

  const cardW = mmToPx(cardSize.width)
  const cardH = mmToPx(cardSize.height)
  const offX  = mmToPx(grid.offsetX)
  const offY  = mmToPx(grid.offsetY)

  return (
    <div className="print-area-wrapper">
      {/* Scale container — visual only, doesn't affect real dimensions */}
      <div
        className="print-area-scale"
        style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}
      >
        {/* The actual A4 canvas — this is what gets printed */}
        <div
          ref={ref}
          className="print-area"
          style={{ width: a4W, height: a4H }}
          data-card-size={cardSize.id}
        >
          {/* Background: white, like paper */}
          <div className="print-area__paper" />

          {/* Card grid — zero-gap, border-box cards */}
          <div
            className="print-area__grid"
            style={{
              left:   offX,
              top:    offY,
              width:  cardW * grid.cols,
              height: cardH * grid.rows,
              display: 'grid',
              gridTemplateColumns: `repeat(${grid.cols}, ${cardW}px)`,
              gridTemplateRows:    `repeat(${grid.rows}, ${cardH}px)`,
            }}
          >
            {Array.from({ length: grid.total }, (_, i) => (
              <CardSlot
                key={i}
                index={i}
                card={cards[i]}
                cardSize={{ width: cardW, height: cardH }}
                uploading={uploadingSlots.has(i)}
                onUpload={onUpload}
                onClear={onClear}
              />
            ))}
          </div>

          {/* Grid info badge — hidden when printing */}
          <div className="print-area__badge no-print">
            {grid.cols} × {grid.rows} = {grid.total} cards
            <span className="print-area__badge-sep">·</span>
            {cardSize.name}
          </div>
        </div>
      </div>

      {/* Spacer so the scrollable area accounts for the scaled height */}
      <div
        className="print-area-spacer"
        style={{ height: a4H * scale + 48 }}
      />
    </div>
  )
})

export default PrintArea
