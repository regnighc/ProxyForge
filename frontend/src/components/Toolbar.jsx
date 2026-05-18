import { useRef } from 'react'
import { CARD_SIZES, calculateGrid } from '../utils/cardSizes'
import './Toolbar.css'

const IconSave    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>
const IconLoad    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17,8 12,3 7,8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
const IconPDF     = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10,9 9,9 8,9"/></svg>
const IconPrint   = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6,9 6,2 18,2 18,9"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
const IconTrash   = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3,6 5,6 21,6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>

export default function Toolbar({
  cardSizeKey, onSizeChange,
  onSaveJSON, onLoadJSON,
  onPrint, onExportPDF,
  onClearAll,
  cards, grid,
  isExporting
}) {
  const loadInputRef = useRef(null)
  const filled = cards.filter(c => c.imageUrl || c.localUrl).length

  return (
    <div className="toolbar">
      {/* Card size selector */}
      <div className="toolbar__section">
        <span className="toolbar__label">Card Format</span>
        <div className="toolbar__size-buttons">
          {Object.values(CARD_SIZES).map(size => {
            const g = calculateGrid(size)
            const active = cardSizeKey === size.id
            return (
              <button
                key={size.id}
                className={`size-btn ${active ? 'size-btn--active' : ''}`}
                onClick={() => onSizeChange(size.id)}
                style={{ '--accent': size.accentColor }}
                title={`${size.name} — ${size.description} — ${g.total} cards per A4`}
              >
                <span className="size-btn__icon">{size.icon}</span>
                <span className="size-btn__name">{size.shortName}</span>
                <span className="size-btn__dim">{size.description}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="toolbar__divider" />

      {/* Template I/O */}
      <div className="toolbar__section toolbar__section--row">
        <span className="toolbar__label">Template</span>
        <div className="toolbar__actions">
          <button className="tool-btn" onClick={onSaveJSON} title="Save template as JSON">
            <IconSave />
            <span>Save</span>
          </button>
          <button className="tool-btn" onClick={() => loadInputRef.current?.click()} title="Load template from JSON">
            <IconLoad />
            <span>Load</span>
          </button>
          <input
            ref={loadInputRef}
            type="file"
            accept=".json,application/json"
            onChange={onLoadJSON}
            className="visually-hidden"
            aria-label="Load template JSON"
          />
        </div>
      </div>

      <div className="toolbar__divider" />

      {/* Print & Export */}
      <div className="toolbar__section toolbar__section--row">
        <span className="toolbar__label">Output</span>
        <div className="toolbar__actions">
          <button
            className="tool-btn tool-btn--primary"
            onClick={onPrint}
            disabled={filled === 0}
            title="Print directly from browser"
          >
            <IconPrint />
            <span>Print</span>
          </button>
          <button
            className="tool-btn tool-btn--primary"
            onClick={onExportPDF}
            disabled={filled === 0 || isExporting}
            title="Export as PDF file"
          >
            <IconPDF />
            <span>{isExporting ? 'Generating…' : 'Export PDF'}</span>
          </button>
        </div>
      </div>

      <div className="toolbar__divider" />

      {/* Clear */}
      <div className="toolbar__section toolbar__section--row toolbar__section--end">
        <button
          className="tool-btn tool-btn--danger"
          onClick={onClearAll}
          disabled={filled === 0}
          title="Clear all cards"
        >
          <IconTrash />
          <span>Clear All</span>
        </button>
      </div>
    </div>
  )
}
