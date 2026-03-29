// src/components/Landing.jsx
export default function Landing({ onStart, onlineCount }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 1 }}>
      <nav className="nav">
        <div className="logo">Flash<span>Meet</span></div>
        <div className="nav-right">
          <div className="nav-stat">🟢 <strong>{onlineCount.toLocaleString()}</strong> online now</div>
          <button className="btn-sm-secondary" onClick={onStart}>Start Chatting →</button>
        </div>
      </nav>

      <div className="hero">
        <div className="hero-badge">⚡ Live · Anonymous · Free</div>
        <h1>
          <span className="line1">Meet the world</span>
          <span className="line2">one face at a time.</span>
        </h1>
        <p className="hero-sub">Random video chats with real people. No account, no drama. Just genuine human connection.</p>
        <div className="cta-group">
          <button className="btn-primary" onClick={onStart}>🎲 Start Random Chat</button>
          <button className="btn-secondary" onClick={onStart}>Browse Features</button>
        </div>
      </div>

      <div className="stats-row">
        {[
          { num: onlineCount.toLocaleString(), label: 'Online Right Now' },
          { num: '1.2M', label: 'Total Chats Today' },
          { num: '140+', label: 'Countries' },
          { num: '4.8★', label: 'User Rating' },
        ].map(s => (
          <div className="stat-item" key={s.label}>
            <div className="stat-num">{s.num}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="features">
        {[
          { icon: '🎥', title: 'HD Video Chat', desc: 'Crystal clear P2P video powered by WebRTC. No lag, no limits.' },
          { icon: '🎲', title: 'Instant Matching', desc: 'Connect with a new stranger in under 3 seconds. Skip anytime.' },
          { icon: '🔒', title: 'Anonymous', desc: 'No sign-up required. Your privacy is protected by design.' },
          { icon: '🌍', title: 'Global Reach', desc: 'Talk to people from 140+ countries in your language.' },
        ].map(f => (
          <div className="feature-card" key={f.title}>
            <div className="feature-icon">{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
