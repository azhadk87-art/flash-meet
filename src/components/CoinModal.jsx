// src/components/CoinModal.jsx
const PACKAGES = [
  { id: 'coins_100',  coins: 100,  price: '$1.99', per: '2¢ per coin',   popular: false },
  { id: 'coins_350',  coins: 350,  price: '$4.99', per: '1.4¢ per coin', popular: true  },
  { id: 'coins_700',  coins: 700,  price: '$9.99', per: '1.4¢ per coin', popular: false },
  { id: 'coins_2000', coins: 2000, price: '$19.99', per: '1¢ per coin',  popular: false },
]

export default function CoinModal({ onClose, onBuy }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <button className="btn-close-modal" onClick={onClose}>✕</button>
        <h2>🪙 Get FlashCoins</h2>
        <p>Unlock premium filters, skip the queue, and send gifts</p>
        <div className="coin-packages">
          {PACKAGES.map(pkg => (
            <div
              key={pkg.id}
              className={`coin-pkg ${pkg.popular ? 'popular' : ''}`}
              onClick={() => onBuy(pkg.coins)}
            >
              <div className="pkg-coins">{pkg.coins} <small>coins</small></div>
              <div className="pkg-price">{pkg.price}</div>
              <div className="pkg-per">{pkg.per}</div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12, textAlign: 'center', color: 'var(--text-muted)', margin: 0 }}>
          🔒 Secure payment · No subscription · Coins never expire
        </p>
      </div>
    </div>
  )
}
