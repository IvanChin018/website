import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { cartCount, subscribe, getProducts, toggleWish, addToCart, getState, money, subscribeNewsletter } from '../lib/store.js'
import ProductImage from './ProductImage.jsx'

// ─── Toasts ──────────────────────────────────────────────────────────────────
let pushToast = null
export function toast(msg, kind = 'ok') {
  pushToast?.({ msg, kind, id: Math.random() })
}
export function ToastHost() {
  const [items, setItems] = useState([])
  pushToast = (t) => {
    setItems((x) => [...x, t])
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== t.id)), 3200)
  }
  return (
    <div className="toasts" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast toast--${t.kind}`}>{t.msg}</div>
      ))}
    </div>
  )
}

// ─── Header ──────────────────────────────────────────────────────────────────
export function Header({ onCartOpen }) {
  const [, force] = useState(0)
  useEffect(() => subscribe(() => force((n) => n + 1)), [])
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const count = cartCount()
  const results = q.trim().length > 1 ? search(q) : []

  return (
    <header className="hdr">
      <div className="hdr__inner wrap">
        <Link to="/" className="brand" aria-label="MONODESK home">
          <svg width="26" height="26" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#151412" /><path d="M8 22V10l8 8 8-8v12" stroke="#f5f2ec" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span>MONODESK</span>
        </Link>
        <nav className={`nav ${open ? 'nav--open' : ''}`}>
          <NavLink to="/shop" onClick={() => setOpen(false)}>Shop all</NavLink>
          <NavLink to="/collections/bestsellers" onClick={() => setOpen(false)}>Bestsellers</NavLink>
          <NavLink to="/stylist" onClick={() => setOpen(false)}>AI Stylist</NavLink>
          <NavLink to="/bundles" onClick={() => setOpen(false)}>Bundles</NavLink>
          <NavLink to="/ops" onClick={() => setOpen(false)} title="Autonomous operations console">Ops ⌁</NavLink>
        </nav>
        <div className="hdr__tools">
          <div className="search" role="search">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && q.trim()) { navigate(`/shop?q=${encodeURIComponent(q)}`); setQ(''); setOpen(false) } }}
              placeholder="Search…"
              aria-label="Search products"
            />
            {results.length > 0 && (
              <div className="search__drop">
                {results.map((p) => (
                  <button key={p.id} onClick={() => { navigate(`/product/${p.handle}`); setQ('') }}>
                    <span className="dot" style={{ background: p.art.accent }} />
                    {p.title} <em>{p.category}</em>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button className="iconbtn hamburger" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>☰</button>
          <button className="iconbtn cartbtn" onClick={onCartOpen} aria-label={`Cart, ${count} items`}>
            Bag{count > 0 && <span className="cartbtn__n">{count}</span>}
          </button>
        </div>
      </div>
      <div className="ticker"><div className="ticker__track">
        {[0, 1].map((k) => (
          <span key={k} className="ticker__set">
            <b>◦ Free carbon-neutral shipping over $75</b>
            <b>◦ 100-night trial on everything</b>
            <b>◦ Lifetime repairs on natural materials</b>
            <b>◦ Same-day dispatch before 2pm</b>
          </span>
        ))}
      </div></div>
    </header>
  )
}

function search(q) {
  const s = q.toLowerCase()
  return getProducts()
    .filter((p) => (p.title + ' ' + p.category + ' ' + p.tags.join(' ') + ' ' + p.seo).toLowerCase().includes(s))
    .slice(0, 6)
}

// ─── Footer ──────────────────────────────────────────────────────────────────
export function Footer() {
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState(null)
  return (
    <footer className="ftr">
      <div className="wrap ftr__grid">
        <div className="ftr__brand">
          <div className="brand brand--ftr">
            <svg width="26" height="26" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#f5f2ec" /><path d="M8 22V10l8 8 8-8v12" stroke="#151412" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span>MONODESK</span>
          </div>
          <p className="ftr__blurb">Minimal desk equipment, engineered for deep work. Designed in Rotterdam, made by people we've met.</p>
          <form
            className="ftr__news"
            onSubmit={(e) => { e.preventDefault(); const r = subscribeNewsletter(email); setMsg(r); if (r.ok) setEmail('') }}
          >
            <input type="email" placeholder="you@desk.co" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email for newsletter" />
            <button>Join</button>
          </form>
          {msg && <p className={`ftr__msg ${msg.ok ? 'ok' : 'bad'}`}>{msg.msg}{msg.coupon ? ` — code ${msg.coupon}` : ''}</p>}
        </div>
        <nav aria-label="Shop">
          <h4>Shop</h4>
          <Link to="/shop">All products</Link>
          <Link to="/collections/bestsellers">Bestsellers</Link>
          <Link to="/bundles">Bundles</Link>
          <Link to="/stylist">AI Desk Stylist</Link>
        </nav>
        <nav aria-label="Support">
          <h4>Support</h4>
          <Link to="/faq">Shipping & returns</Link>
          <Link to="/faq">Lifetime repairs</Link>
          <Link to="/track">Track an order</Link>
          <Link to="/faq">FAQ</Link>
        </nav>
        <nav aria-label="Company">
          <h4>Company</h4>
          <Link to="/about">Material ethic</Link>
          <Link to="/ops">Operations console</Link>
          <Link to="/wishlist">Wishlist</Link>
        </nav>
      </div>
      <div className="wrap ftr__base">
        <span>© {new Date().getFullYear()} MONODESK — the store runs itself; nothing ships without a human signature.</span>
        <span className="pay">USD $ · Visa · Mastercard · Amex · iDEAL · Apple Pay</span>
      </div>
    </footer>
  )
}

// ─── Product card ────────────────────────────────────────────────────────────
export function ProductCard({ p, compact = false }) {
  const wished = getState().wishlist.includes(p.id)
  const badgeText = p.lowStock
    ? `Only ${p.stock} left`
    : p.badge || (p.compareAt && p.compareAt > p.price ? `Save ${money(p.compareAt - p.price)}` : null)
  return (
    <article className={`card ${compact ? 'card--sm' : ''}`}>
      <Link to={`/product/${p.handle}`} className="card__img" aria-label={p.title}>
        <ProductImage id={p.id} art={p.art} index={0} w={640} alt={p.title} />
        {badgeText && !p.soldOut && <span className="card__badge">{badgeText}</span>}
        {p.soldOut && <span className="card__soldout">Sold out — restocking</span>}
      </Link>
      <div className="card__body">
        <span className="card__cat">{p.category}</span>
        <Link to={`/product/${p.handle}`} className="card__title">{p.title}</Link>
        <div className="card__meta">
          <span className="stars" aria-label={`${p.rating} out of 5`}>
            {'★'.repeat(Math.round(p.rating))}<i>{'☆'.repeat(5 - Math.round(p.rating))}</i>
          </span>
          <span className="card__rc">({p.reviewCount})</span>
        </div>
        <div className="card__row">
          <span className="price">
            {money(p.price)}
            {p.compareAt && p.compareAt > p.price && <s>{money(p.compareAt)}</s>}
          </span>
          <div className="card__acts">
            <button
              className={`wish ${wished ? 'wish--on' : ''}`}
              onClick={() => { toggleWish(p.id); toast(wished ? 'Removed from wishlist' : `${p.title} saved to wishlist`) }}
              aria-label="Toggle wishlist"
            >{wished ? '♥' : '♡'}</button>
            <button
              className="btn btn--small"
              disabled={p.soldOut}
              onClick={() => { addToCart(p.id); toast(`${p.title} added to bag`) }}
            >
              {p.soldOut ? 'Sold out' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
