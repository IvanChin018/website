import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getOrder, advanceOrders, subscribe, money } from '../lib/store.js'
import ProductImage from '../components/ProductImage.jsx'

const STAGES = ['Payment authorised', 'Packing at bench', 'Handed to carrier', 'In transit', 'Delivered']

export default function OrderStatus() {
  const { id } = useParams()
  const [, force] = useState(0)
  useEffect(() => subscribe(() => force((n) => n + 1)), [])
  useEffect(() => {
    advanceOrders()
    const iv = setInterval(advanceOrders, 5000)
    return () => clearInterval(iv)
  }, [id])

  const o = getOrder(id)
  if (!o) return (
    <div className="page wrap empty">
      <h2>No order found for {id}</h2>
      <p>Orders live in this browser's store ledger (demo mode). Try <Link to="/track">Track an order</Link> or place something new.</p>
      <Link to="/shop" className="btn">Back to shop</Link>
    </div>
  )

  const pct = (o.statusIdx / (STAGES.length - 1)) * 100
  const eta = new Date(o.createdAt + 3 * 86400000).toDateString()

  return (
    <div className="page wrap order">
      <div className="order__head">
        <div>
          <span className="eyebrow">Order {o.id}</span>
          <h1>{o.statusIdx === 4 ? 'Delivered — enjoy it.' : 'On its way.'}</h1>
          <p className="muted">Confirmation sent to <b>{o.customer.email}</b> · {new Date(o.createdAt).toLocaleString()}</p>
        </div>
        <div className="order__eta">
          <span>Estimated arrival</span><b>{eta}</b>
          <small>{o.carrier} · tracking {o.tracking}</small>
        </div>
      </div>

      <div className="order__progress">
        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
        <ol>{STAGES.map((s, i) => (
          <li key={s} className={i <= o.statusIdx ? 'done' : ''}>
            <span className="pt" />{s}
            {o.timeline[i] && <small>{new Date(o.timeline[i].at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>}
          </li>
        ))}</ol>
        <p className="muted small">⌁ The fulfilment agent advances this order autonomously — each stage lands as the warehouse sim confirms it.</p>
      </div>

      <div className="order__grid">
        <section>
          <h3>Items</h3>
          <ul className="order__items">
            {o.lines.map((l) => (
              <li key={l.productId + l.color}>
                <Link to={`/product/${l.handle}`} className="thumb"><ProductImage id={l.id || null} photo={l.photo || null} art={{ kind: "mat", accent: "#8a8a8a" }} index={0} w={160} alt={l.title || "Item"} /></Link>
                <div><Link to={`/product/${l.handle}`}><b>{l.title}</b></Link><small>{l.color} × {l.qty}</small></div>
                <span>{money(l.unitPrice * l.qty)}</span>
              </li>
            ))}
          </ul>
        </section>
        <aside>
          <h3>Payment</h3>
          <div className="sum__row"><span>Subtotal</span><span>{money(o.totals.subtotal)}</span></div>
          {o.totals.discount > 0 && <div className="sum__row"><span>Discount ({o.coupon})</span><span className="accent">−{money(o.totals.discount)}</span></div>}
          <div className="sum__row"><span>Shipping</span><span>{o.totals.shipping === 0 ? 'Free' : money(o.totals.shipping)}</span></div>
          <div className="sum__row"><span>Tax</span><span>{money(o.totals.tax)}</span></div>
          <div className="sum__total"><span>Paid</span><strong>{money(o.totals.total)}</strong></div>
          <h3>Ship to</h3>
          <p className="small">{o.customer.name}<br />{o.customer.address}<br />{o.customer.city} {o.customer.zip}, {o.customer.country}</p>
          <Link to="/shop" className="btn btn--ghost grow">Keep shopping</Link>
        </aside>
      </div>
    </div>
  )
}
