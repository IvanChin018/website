import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cartTotals, setQty, removeFromCart, subscribe, money, applyCoupon, addToCart, getProduct } from '../lib/store.js'
import ProductImage from './ProductImage.jsx'
import { toast } from './ui.jsx'
import { getProducts } from '../lib/store.js'

export default function CartDrawer({ open, onClose }) {
  const [, force] = useState(0)
  const [code, setCode] = useState('')
  useEffect(() => subscribe(() => force((n) => n + 1)), [])
  const t = cartTotals()
  const navigate = useNavigate()

  // autonomous cross-sell: best affinity partner not yet in cart
  const inCart = new Set(t.lines.map((l) => l.productId))
  const anchor = t.lines[0]?.product
  const suggestion =
    (anchor?.aff || [])
      .map((id) => getProduct(id))
      .find((p) => p && !inCart.has(p.id) && !p.soldOut) ||
    getProducts().find((p) => p.badge === 'Bestseller' && !inCart.has(p.id) && !p.soldOut)

  if (!open) return null
  return (
    <div className="drawer-root">
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="Shopping bag">
        <div className="drawer__head">
          <h3>Your bag {t.lines.length > 0 && <span>({t.lines.reduce((n, l) => n + l.qty, 0)})</span>}</h3>
          <button onClick={onClose} aria-label="Close bag">✕</button>
        </div>

        {t.lines.length === 0 ? (
          <div className="drawer__empty">
            <p>Your bag is quiet. Everything starts with a mat.</p>
            <Link to="/shop" className="btn" onClick={onClose}>Browse the shop</Link>
          </div>
        ) : (
          <>
            <div className="drawer__free-ship">
              {t.subtotal >= 7500 ? (
                <span className="ok">✓ Free carbon-neutral shipping unlocked</span>
              ) : (
                <span>{money(7500 - t.subtotal)} away from free shipping
                  <span className="bar"><i style={{ width: `${Math.min(100, (t.subtotal / 7500) * 100)}%` }} /></span>
                </span>
              )}
            </div>
            <ul className="drawer__lines">
              {t.lines.map((l) => (
                <li key={l.productId + l.color}>
                  <Link to={`/product/${l.product.handle}`} onClick={onClose} className="line__img">
                    <ProductImage id={l.productId} art={l.product.art} index={1} w={200} alt={l.product.title} />
                  </Link>
                  <div className="line__info">
                    <Link to={`/product/${l.product.handle}`} onClick={onClose}>{l.product.title}</Link>
                    <small>{l.color} · {money(l.product.price)}</small>
                    <div className="line__qty">
                      <button onClick={() => setQty(l.productId, l.color, l.qty - 1)} aria-label="Decrease">−</button>
                      <span>{l.qty}</span>
                      <button onClick={() => setQty(l.productId, l.color, Math.min(l.qty + 1, l.product.stock))} aria-label="Increase">+</button>
                      <button className="line__rm" onClick={() => removeFromCart(l.productId, l.color)}>Remove</button>
                    </div>
                  </div>
                  <strong>{money(l.product.price * l.qty)}</strong>
                </li>
              ))}
            </ul>

            {suggestion && (
              <div className="drawer__xsell">
                <div>
                  <span>Frequently bought together</span>
                  <b>{suggestion.title}</b> — {suggestion.subtitle}
                </div>
                <button className="btn btn--small" onClick={() => { addToCart(suggestion.id); toast(`${suggestion.title} added`) }}>
                  Add {money(suggestion.price)}
                </button>
              </div>
            )}

            <div className="drawer__coupon">
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Discount code" aria-label="Discount code" />
              <button onClick={() => { const r = applyCoupon(code); toast(r.msg, r.ok ? 'ok' : 'bad'); if (r.ok) setCode('') }}>Apply</button>
            </div>

            <div className="drawer__sum">
              <Row k="Subtotal" v={money(t.subtotal)} />
              {t.discount > 0 && <Row k={`Discount (${t.couponCode})`} v={`−${money(t.discount)}`} accent />}
              <Row k="Shipping" v={t.shipping === 0 ? 'Free' : money(t.shipping)} />
              <Row k="Estimated tax" v={money(t.tax)} />
              <div className="sum__total"><span>Total</span><strong>{money(t.total)}</strong></div>
            </div>

            <button
              className="btn btn--big"
              onClick={() => { onClose(); navigate('/checkout') }}
            >
              Checkout · {money(t.total)}
            </button>
            <p className="drawer__secure">🔒 Simulated secure checkout · Visa, MC, Amex, iDEAL, Apple Pay</p>
          </>
        )}
      </aside>
    </div>
  )
}

const Row = ({ k, v, accent }) => (
  <div className="sum__row"><span>{k}</span><span className={accent ? 'accent' : ''}>{v}</span></div>
)
