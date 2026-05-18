import './Header.css'

export default function Header({ filledCount, totalCount, cardSizeKey }) {
  return (
    <header className="header">
      <div className="header__brand">
        <div className="header__logo">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="2" y="4" width="16" height="22" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/>
            <rect x="8" y="2" width="16" height="22" rx="2" fill="var(--bg-panel)" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M12 10h8M12 14h8M12 18h5" stroke="var(--gold)" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>
        <div className="header__title-group">
          <span className="header__title">ProxyForge</span>
          <span className="header__sub">Trading Card Proxy Maker</span>
        </div>
      </div>

      <div className="header__status">
        <div className="header__pill">
          <span className="header__pill-dot" />
          <span>A4 · Portrait</span>
        </div>
        <div className="header__pill">
          <span>{filledCount} / {totalCount} cards filled</span>
        </div>
      </div>
    </header>
  )
}
