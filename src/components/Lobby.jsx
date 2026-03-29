// src/components/Lobby.jsx
import { useState } from 'react'

export default function Lobby({ coins, onStart, onBuyCoins }) {
  const [mode, setMode] = useState('video')

  return (
    <div className="lobby-wrap">
      <div className="lobby-header">
        <h2>Ready to meet someone?</h2>
        <p>Choose your chat mode and preferences below</p>
      </div>

      <div className="lobby-card">
        {/* Coin bar */}
        <div className="coin-bar">
          <div className="coin-left">
            <div className="coin-icon">🪙</div>
            <div>
              <div className="coin-amount">{coins.toLocaleString()}</div>
              <div className="coin-label">FlashCoins</div>
            </div>
          </div>
          <button className="btn-buy-coins" onClick={onBuyCoins}>+ Buy More</button>
        </div>

        {/* Mode */}
        <div className="filter-section">
          <h3>Chat Mode</h3>
          <div className="mode-grid">
            {[
              { key: 'video', icon: '🎥', name: 'Video', desc: 'Face to face' },
              { key: 'text',  icon: '💬', name: 'Text Only', desc: 'Stay anonymous' },
            ].map(m => (
              <div
                key={m.key}
                className={`mode-card ${mode === m.key ? 'active' : ''}`}
                onClick={() => setMode(m.key)}
              >
                <div className="mode-icon">{m.icon}</div>
                <div className="mode-name">{m.name}</div>
                <div className="mode-desc">{m.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="filter-section">
          <h3>Filters <span style={{ color: 'var(--gold)', fontSize: 11, marginLeft: 6 }}>PRO FEATURES</span></h3>
          <div className="filter-grid">
            <div className="filter-option active">
              <span>🌍</span> Any Region
            </div>
            {[
              { icon: '🇮🇳', label: 'India Only', cost: 50 },
              { icon: '👩', label: 'Female Only', cost: 80 },
              { icon: '🔥', label: 'Interests', cost: 30 },
            ].map(f => (
              <div key={f.label} className="filter-option locked" onClick={onBuyCoins}>
                <span>{f.icon}</span> {f.label}
                <span className="lock-badge">{f.cost}🪙</span>
              </div>
            ))}
          </div>
        </div>

        <button className="btn-start" onClick={() => onStart(mode)}>⚡ Find a Match Now</button>
      </div>
    </div>
  )
}
