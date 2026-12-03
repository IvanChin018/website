import { useEffect, useMemo, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getProduct, getProducts, addToCart, money, subscribe, toggleWish, getState, getReviews, addReview, track } from '../lib/store.js'
import ProductImage from '../components/ProductImage.jsx'
import { ProductCard, toast } from '../components/ui.jsx'

export default function Product() {
  const { handle } = useParams()
  const navigate = useNavigate()
  const [, force] = useState(0)
  useEffect(() => subscribe(() => force((n) => n + 1)), [])
  const p = getProduct(handle)
  const [color, setColor] = useState(p?.colors[0]?.name)
  const [qty, setQtyLocal] = useState(1)
  const [tab, setTab] = useState('story')
  const [shot, setShot] = useState(0)
  const [zoom, setZoom] = useState(null)

  useEffect(() => { if (p) { track('product_view', { id: p.id }); document.title = `${p.title} — MONODESK` } }, [p?.id])
  useEffect(() => { setColor(getProduct(handle)?.colors[0]?.name); setQtyLocal(1); setShot(0) }, [handle])

  const reviews = p ? getReviews(p.id) : []
  const wished = p ? getState().wishlist.includes(p.id) : false

  const alsoLike = useMemo(() => {
    if (!p) return []
    const aff = p.aff.map((id) => getProducts().find((x) => x.id === id)).filter(Boolean)
    const sameCat = getProducts().filter((x) => x.category === p.category && x.id !== p.id)
    return [...aff, ...sameCat].filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i).slice(0, 4)
  }, [p?.id])

  if (!p) return <div className="page wrap empty"><h2>No product at this address.</h2><Link to="/shop" className="btn">Back to shop</Link></div>

  const bundleMate = p.aff.map((id) => getProduct(id)).find((x) => x && !x.soldOut)
  const bundlePrice = bundleMate ? Math.round((p.price + bundleMate.price) * 0.9) : null

  return (
    <div className="page wrap pdp">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <Link to={`/shop?cat=${encodeURIComponent(p.category)}`}>{p.category}</Link> / <b>{p.title}</b>
      </nav>

      <div className="pdp__top">
        <div className="pdp__gallery">
          <div className="pdp__main-art" onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }) }} onMouseLeave={() => setZoom(null)}>
            <ProductImage id={p.id} art={p.art} index={shot} w={1100} eager alt={`${p.title} — studio view ${shot + 1}`} zoom={zoom} />
            <span className="pdp__zoomhint">Hover to zoom</span>
            <div className="pdp__gallerynav">
              {[0, 1, 2, 3].map((i) => (
                <button key={i} className={shot === i ? 'on' : ''} onClick={() => setShot(i)} aria-label={`View ${i + 1}`}>{i + 1}</button>
              ))}
            </div>
          </div>
          <div className="pdp__thumbs">
            {[0, 1, 2, 3].map((i) => (
              <button key={i} className={shot === i ? 'on' : ''} onClick={() => setShot(i)} aria-label={`Studio view ${i + 1}`}>
                <ProductImage id={p.id} art={p.art} index={i} w={240} alt={`${p.title} view ${i + 1}`} />
              </button>
            ))}
            <span className="pdp__shotnote">Studio photography · {p.colors.length} finishes: {p.colors.map((c) => c.name).join(' / ')}</span>
          </div>
        </div>

        <div className="pdp__buy">
          <span className="eyebrow">{p.category}{p.badge ? ` · ${p.badge}` : ''}</span>
          <h1>{p.title}</h1>
          <p className="pdp__sub">{p.subtitle}</p>
          <div className="pdp__rating">
            <span className="stars">{'★'.repeat(Math.round(p.rating))}<i>{'☆'.repeat(5 - Math.round(p.rating))}</i></span>
            <a href="#reviews">{p.rating} · {p.reviewCount} reviews</a>
          </div>
          <div className="pdp__price price">
            {money(p.price)}
            {p.compareAt > p.price && <s>{money(p.compareAt)}</s>}
            {p.compareAt > p.price && <em className="save">Save {money(p.compareAt - p.price)}</em>}
          </div>
          <p className={`stockline ${p.soldOut ? 'out' : p.lowStock ? 'low' : 'in'}`}>
            {p.soldOut ? 'Sold out — the engine has raised an emergency restock PO.' : p.lowStock ? `Only ${p.stock} left — selling ~${p.dailyVelocity}/day` : `${p.stock} in stock · ships today`}
          </p>

          <div className="pdp__colors">
            <span>Colour — {color}</span>
            <div>{p.colors.map((c) => (
              <button key={c.name} className={`swatch ${color === c.name ? 'on' : ''}`} style={{ background: c.hex }} onClick={() => setColor(c.name)} aria-label={c.name} title={c.name} />
            ))}</div>
          </div>

          <div className="pdp__actions">
            <div className="qtybox">
              <button onClick={() => setQtyLocal((n) => Math.max(1, n - 1))}>−</button>
              <span>{qty}</span>
              <button onClick={() => setQtyLocal((n) => Math.min(p.stock || 1, n + 1))}>+</button>
            </div>
            <button className="btn btn--big grow" disabled={p.soldOut}
              onClick={() => { for (let i = 0; i < qty; i++) addToCart(p.id, 1, color); toast(`${p.title} × ${qty} added to bag`); }}>
              {p.soldOut ? 'Notify me when back' : `Add to bag · ${money(p.price * qty)}`}
            </button>
            <button className={`wish wish--lg ${wished ? 'wish--on' : ''}`} onClick={() => { toggleWish(p.id); toast(wished ? 'Removed from wishlist' : 'Saved to wishlist') }} aria-label="Wishlist">{wished ? '♥' : '♡'}</button>
          </div>

          {bundleMate && bundlePrice && (
            <div className="pdp__xsell">
              <span>Goes perfectly with</span>
              <div className="pdp__xsell-row">
                <Link to={`/product/${bundleMate.handle}`} className="pdp__xsell-art"><ProductImage id={bundleMate.id} art={bundleMate.art} index={0} w={360} alt={bundleMate.title} /></Link>
                <div>
                  <Link to={`/product/${bundleMate.handle}`}><b>{bundleMate.title}</b></Link>
                  <small>{bundleMate.subtitle}</small>
                </div>
                <button className="btn btn--small" onClick={() => { addToCart(bundleMate.id); toast(`${bundleMate.title} added`) }}>+ Bag</button>
              </div>
              <button className="linkbtn" onClick={() => { addToCart(p.id, qty, color); addToCart(bundleMate.id); toast(`Pair added — ${(10).toString()}% off applies at $200+`, 'ok') }}>
                Add both · {money(bundlePrice)} pair price →
              </button>
            </div>
          )}

          <ul className="pdp__promise">
            <li>🚚 Free carbon-neutral shipping over $75</li>
            <li>🌙 100-night trial, returns covered</li>
            <li>🛠 Lifetime repairs on natural materials</li>
            <li>↻ 30-day price protection — we refund the difference</li>
          </ul>
        </div>
      </div>

      {/* Tabs */}
      <div className="pdp__tabs">
        <div className="tabs">
          {[['story', 'The story'], ['specs', 'Specs & care'], ['ship', 'Shipping & returns'], ['reviews', `Reviews (${reviews.length})`]].map(([k, l]) => (
            <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        {tab === 'story' && (
          <div className="tabpanel prose">
            <p>{p.description}</p>
            <ul>{p.features.map((f) => <li key={f}>✓ {f}</li>)}</ul>
          </div>
        )}
        {tab === 'specs' && (
          <div className="tabpanel">
            <table className="speclist">{Object.entries(p.specs).map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}</table>
            <p className="muted small">SKU {p.sku} · margin {p.marginPct}% · tracked by the pricing engine with a floor of {money(Math.round(p.cost * 1.35))}</p>
          </div>
        )}
        {tab === 'ship' && (
          <div className="tabpanel prose">
            <p>Ordered before 2pm? It leaves the bench the same afternoon, packed in recycled pulp — no plastic anywhere in the box. Carbon-neutral carriers only (DHL GoGreen / UPS CN).</p>
            <p>Changed your mind within 100 nights? We email a prepaid label for anything over $50 and refund the moment the parcel is scanned. Electronics carry a 3-year warranty; leather, wood, stone and brass carry lifetime repairs.</p>
          </div>
        )}
        {tab === 'reviews' && (
          <div className="tabpanel" id="reviews">
            <ReviewForm p={p} onDone={() => force((n) => n + 1)} />
            <ul className="reviewlist">
              {reviews.map((r, i) => (
                <li key={i}>
                  <div className="review__head">
                    <span className="stars">{'★'.repeat(r.rating)}<i>{'☆'.repeat(5 - r.rating)}</i></span>
                    <b>{r.title}</b>
                    {r.verified && <span className="vtag">✓ Verified buyer</span>}
                    <span className="date">{r.date}</span>
                  </div>
                  <p>{r.body}</p>
                  <small>{r.name}</small>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Cross-sells */}
      <section className="sec">
        <div className="sec__head"><h2>Completes the setup</h2><Link to="/stylist">Or ask the AI stylist →</Link></div>
        <div className="grid grid--4">{alsoLike.map((x) => <ProductCard key={x.id} p={x} compact />)}</div>
      </section>
    </div>
  )
}

function ReviewForm({ p, onDone }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ rating: 5, name: '', title: '', body: '' })
  if (!open) return <button className="btn btn--ghost" onClick={() => setOpen(true)}>Write a review</button>
  return (
    <form className="reviewform" onSubmit={(e) => {
      e.preventDefault()
      if (!f.name || !f.body) return toast('Name and review text required', 'bad')
      addReview(p.id, f); setOpen(false); onDone(); toast('Review published — thank you')
      setF({ rating: 5, name: '', title: '', body: '' })
    }}>
      <div className="stars-pick">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} className={n <= f.rating ? 'on' : ''} onClick={() => setF({ ...f, rating: n })} aria-label={`${n} stars`}>★</button>
        ))}
      </div>
      <input placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <input placeholder="Review headline" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <textarea placeholder="How does it live on your desk?" rows="3" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
      <div><button className="btn btn--small">Publish</button> <button type="button" className="linkbtn" onClick={() => setOpen(false)}>Cancel</button></div>
    </form>
  )
}
