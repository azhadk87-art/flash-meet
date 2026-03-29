// src/components/Matching.jsx
import { useEffect, useState } from 'react'

export default function Matching({ onCancel }) {
  const [secs, setSecs] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setSecs(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  const m = Math.floor(secs / 60)
  const s = secs % 60
  const display = `${m}:${s.toString().padStart(2, '0')}`

  return (
    <div className="matching-wrap">
      <div className="matching-visual">
        <div className="pulse-ring" />
        <div className="pulse-ring" />
        <div className="pulse-ring" />
        <div className="matching-center">👁️</div>
      </div>
      <div className="matching-text">
        <h2>Finding your match...</h2>
        <p>Looking for someone to chat with</p>
      </div>
      <div className="matching-timer">{display}</div>
      <button className="btn-cancel" onClick={onCancel}>✕ Cancel</button>
    </div>
  )
}
