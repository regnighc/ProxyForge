import { useState, useRef } from 'react'
import './CardSlot.css'

const IconUpload = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
    <polyline points="17,8 12,3 7,8"/>
    <line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
)

const IconDrop = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2L2 7l10 5 10-5-10-5z"/>
    <path d="M2 17l10 5 10-5"/>
    <path d="M2 12l10 5 10-5"/>
  </svg>
)

const IconX = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/>
    <line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
)

const IconReplace = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 2v6h-6"/>
    <path d="M3 12a9 9 0 0115-6.7L21 8"/>
    <path d="M3 22v-6h6"/>
    <path d="M21 12a9 9 0 01-15 6.7L3 16"/>
  </svg>
)

export default function CardSlot({ index, card, cardSize, uploading, onUpload, onClear }) {
  const [isDragOver, setIsDragOver] = useState(false)
  const dragCount = useRef(0)
  const fileInputRef = useRef(null)

  const imageUrl = card?.localUrl || card?.imageUrl
  const hasImage = !!imageUrl

  // ── Drag handlers ──
  const onDragEnter = (e) => {
    e.preventDefault()
    dragCount.current++
    if ([...e.dataTransfer.items].some(i => i.kind === 'file' && i.type.startsWith('image/'))) {
      setIsDragOver(true)
    }
  }
  const onDragOver  = (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' }
  const onDragLeave = (e) => {
    e.preventDefault()
    dragCount.current--
    if (dragCount.current === 0) setIsDragOver(false)
  }
  const onDrop = (e) => {
    e.preventDefault()
    dragCount.current = 0
    setIsDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file?.type.startsWith('image/')) onUpload(index, file)
  }

  // ── Click to upload ──
  const handleClick = () => { if (!hasImage && !uploading) fileInputRef.current?.click() }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) onUpload(index, file)
    e.target.value = ''
  }

  const wPx = cardSize.width  * (96 / 25.4)
  const hPx = cardSize.height * (96 / 25.4)

  return (
    <div
      className={[
        'card-slot',
        isDragOver   ? 'card-slot--drag-over' : '',
        hasImage     ? 'card-slot--filled'    : 'card-slot--empty',
        uploading    ? 'card-slot--uploading' : ''
      ].filter(Boolean).join(' ')}
      style={{ width: wPx, height: hPx }}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={handleClick}
      role={!hasImage ? 'button' : undefined}
      tabIndex={!hasImage ? 0 : undefined}
      onKeyDown={e => { if (!hasImage && (e.key === 'Enter' || e.key === ' ')) handleClick() }}
      aria-label={hasImage ? `Card slot ${index + 1} — filled` : `Card slot ${index + 1} — click or drop to add image`}
    >
      {hasImage ? (
        <>
          <img
            src={imageUrl}
            alt={`Card ${index + 1}`}
            className="card-slot__img"
            draggable={false}
          />

          {/* Hover overlay with actions */}
          <div className="card-slot__overlay">
            <button
              className="card-slot__action-btn card-slot__action-btn--replace"
              onClick={e => { e.stopPropagation(); fileInputRef.current?.click() }}
              title="Replace image"
              aria-label="Replace image"
            >
              <IconReplace />
            </button>
            <button
              className="card-slot__action-btn card-slot__action-btn--remove"
              onClick={e => { e.stopPropagation(); onClear(index) }}
              title="Remove image"
              aria-label="Remove image"
            >
              <IconX />
            </button>
          </div>

          {/* Upload progress spinner over image */}
          {uploading && (
            <div className="card-slot__uploading-overlay">
              <div className="card-slot__spinner" />
            </div>
          )}
        </>
      ) : (
        <div className="card-slot__placeholder">
          <span className="card-slot__num">{index + 1}</span>
          {uploading ? (
            <div className="card-slot__spinner" />
          ) : isDragOver ? (
            <>
              <IconDrop />
              <span className="card-slot__hint">Drop image</span>
            </>
          ) : (
            <>
              <IconUpload />
              <span className="card-slot__hint">Drop or click</span>
            </>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange}
        aria-hidden="true"
        style={{ display: 'none' }}
      />
    </div>
  )
}
