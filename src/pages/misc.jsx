import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { faqs } from '../data/catalog.js'
import { getState, getOrder } from '../lib/store.js'
import { ProductCard } from '../components/ui.jsx'
import { getProduct } from '../lib/store.js'

export function FAQ() {
  const [open, setOpen] = useState(0)
  return (
    <div className="page wrap prose-page">
      <span className="eyebrow">Support</span>
      <h1>Frequently asked</h1>
      <div className="faq">
        {faqs.map((f, i) => (
          <details key={f.q} open={open === i} onClick={() => setOpen(i)}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
      <p className="muted">Still stuck? The concierge bottom-right answers instantly, 24/7.</p>
    </div>
  )
}

export function About() {
  return (
    <div className="page wrap prose-page">
      <span className="eyebrow">Company</span>
      <h1>The material ethic</h1>
      <p className="prose">MONODESK began with a simple irritation: desk accessories were either disposable plastic or precious objects you're afraid to use. We wanted the middle — tools that look quiet, work loud, and improve as they're marked by life.</p>
      <p className="prose">So we source like it matters. Full-grain offcuts from a Tuscan tannery we've walked through. Basalt from a quarry that caps its extraction. Brass that's milled, not plated. Everything is designed to be repaired, and everything is guaranteed for life where physics allows.</p>
      <h2>And the store itself?</h2>
      <p className="prose">It runs autonomously. An operations engine watches sell-through against stock, raises replenishment POs before anything sells out, nudges prices within strict margin floors, and only sends email when behaviour says it would genuinely help. You can read every decision it makes in the <Link to="/ops">operations console</Link> — that transparency is the whole point.</p>
      <div className="hero__cta"><Link to="/shop" className="btn btn--big">Shop the collection</Link><Link to="/ops" className="btn btn--ghost btn--big">Watch the engine work</Link></div>
    </div>
  )
}

export function Wishlist() {
  const state = getState()
  const items = state.wishlist.map((id) => getProduct(id)).filter(Boolean)
  return (
    <div className="page wrap">
      <div className="shop__head"><div><h1>Your wishlist</h1><p className="muted">{items.length ? 'The engine will nudge you if any of these run low.' : 'Saved pieces live here — tap ♡ on anything.'}</p></div></div>
      {items.length ? <div className="grid grid--4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div> : (
        <div className="empty"><p>Nothing saved yet.</p><Link to="/shop" className="btn">Browse the shop</Link></div>
      )}
    </div>
  )
}

export function TrackOrder() {
  const [q, setQ] = useState('')
  const [err, setErr] = useState(false)
  const navigate = useNavigate()
  return (
    <div className="page wrap prose-page">
      <span className="eyebrow">Support</span>
      <h1>Track an order</h1>
      <form className="trackform" onSubmit={(e) => {
        e.preventDefault()
        const o = getOrder(q.trim())
        if (o) navigate(`/orders/${o.id}`)
        else setErr(true)
      }}>
        <input value={q} onChange={(e) => { setQ(e.target.value); setErr(false) }} placeholder="MD12345678" aria-label="Order number" />
        <button className="btn">Track</button>
      </form>
      {err && <p className="bad">No order with that number in this browser's ledger (demo orders are stored locally).</p>}
      {getState().orders.length > 0 && (
        <p className="muted small">Recent: {getState().orders.slice(0, 4).map((o) => <Link key={o.id} to={`/orders/${o.id}`}> {o.id}</Link>)}</p>
      )}
    </div>
  )
}

export function NotFound() {
  return (
    <div className="page wrap empty">
      <h1 style={{ fontSize: '4rem' }}>404</h1>
      <p>This aisle doesn't exist. The tidy alternative:</p>
      <div className="hero__cta"><Link to="/shop" className="btn">Shop all</Link><Link to="/" className="btn btn--ghost">Home</Link></div>
    </div>
  )
}
