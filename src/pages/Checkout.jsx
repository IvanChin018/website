import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cartTotals, placeOrder, money, emailOrderReceipt, subscribeNewsletter } from '../lib/store.js'
import ProductImage from '../components/ProductImage.jsx'
import { toast } from '../components/ui.jsx'

const STEPS = ['Information', 'Shipping', 'Payment']

export default function Checkout() {
  const t = cartTotals()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    email: '', name: '', address: '', city: '', zip: '', country: 'United States',
    shipMethod: 'standard', card: '', exp: '', cvc: '',
  })
  const [placing, setPlacing] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  if (!t.lines.length) {
    return (
      <div className="page wrap empty">
        <h2>Nothing to check out — your bag is empty.</h2>
        <p>The AI stylist can build one for you in under a minute.</p>
        <div className="hero__cta"><Link to="/shop" className="btn">Shop all</Link><Link to="/stylist" className="btn btn--ghost">AI Stylist</Link></div>
      </div>
    )
  }

  const validStep = () => {
    if (step === 0) {
      if (!/^\S+@\S+\.\S+$/.test(form.email)) return toast('Enter a valid email', 'bad')
      if (!form.name || !form.address || !form.city || !form.zip) return toast('Complete the shipping address', 'bad')
    }
    if (step === 2 && form.payMethod !== 'ideal') {
      if (form.card.replace(/\s/g, '').length < 15 || !/^\d\d\/\d\d$/.test(form.exp) || form.cvc.length < 3)
        return toast('Check card details (try 4242 4242 4242 4242)', 'bad')
    }
    return true
  }

  const place = () => {
    if (!validStep()) return
    setPlacing(true)
    setTimeout(() => {
      const order = placeOrder({ email: form.email, name: form.name, address: form.address, city: form.city, zip: form.zip, country: form.country, method: form.shipMethod })
      subscribeNewsletter(form.email)
      emailOrderReceipt(order)
      toast('Payment authorised — order confirmed')
      navigate(`/orders/${order.id}`)
    }, 900)
  }

  return (
    <div className="page wrap checkout">
      <div className="checkout__head">
        <Link to="/" className="brand"><svg width="24" height="24" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#151412" /><path d="M8 22V10l8 8 8-8v12" stroke="#f5f2ec" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg><span>MONODESK</span></Link>
        <div className="steps">{STEPS.map((s, i) => <span key={s} className={i === step ? 'on' : i < step ? 'done' : ''}>{i < step ? '✓ ' : ''}{s}</span>)}</div>
      </div>

      <div className="checkout__grid">
        <div className="checkout__form">
          {step === 0 && (
            <section>
              <h2>Contact</h2>
              <label>Email<input type="email" value={form.email} onChange={set('email')} placeholder="you@desk.co" autoComplete="email" /></label>
              <p className="muted small">A receipt and live tracking link will be sent here. We never sell lists — the marketing engine only emails what you trigger.</p>
              <h2>Ship to</h2>
              <label>Full name<input value={form.name} onChange={set('name')} autoComplete="name" /></label>
              <label>Address<input value={form.address} onChange={set('address')} placeholder="Keizersgracht 1" autoComplete="street-address" /></label>
              <div className="row3">
                <label>City<input value={form.city} onChange={set('city')} /></label>
                <label>Postal<input value={form.zip} onChange={set('zip')} /></label>
                <label>Country
                  <select value={form.country} onChange={set('country')}>
                    {['United States', 'Netherlands', 'Germany', 'United Kingdom', 'Canada', 'Australia', 'Japan'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
              </div>
            </section>
          )}

          {step === 1 && (
            <section>
              <h2>Delivery method</h2>
              {[
                ['standard', 'Carbon-neutral standard', '3–5 business days', t.shipping === 0 ? 'Free' : money(t.shipping)],
                ['express', 'Express bench-to-desk', '1–2 business days', money(t.shipping + 900)],
                ['pickup', 'Pickup point (EU & US cities)', 'Ready in 24h', 'Free'],
              ].map(([k, title, eta, price]) => (
                <label key={k} className={`radio ${form.shipMethod === k ? 'on' : ''}`}>
                  <input type="radio" name="ship" checked={form.shipMethod === k} onChange={() => setForm({ ...form, shipMethod: k })} />
                  <span><b>{title}</b><small>{eta}</small></span><em>{price}</em>
                </label>
              ))}
              <p className="muted small">Packed in recycled pulp. Plastic-free since day one; carrier emissions fully offset.</p>
            </section>
          )}

          {step === 2 && (
            <section>
              <h2>Payment</h2>
              <div className="paytabs">
                {[['card', '💳 Card'], ['ideal', 'iDEAL'], ['applepay', ' Pay']].map(([k, l]) => (
                  <button key={k} className={(form.payMethod || 'card') === k ? 'on' : ''} onClick={() => setForm({ ...form, payMethod: k })}>{l}</button>
                ))}
              </div>
              {(form.payMethod || 'card') === 'card' ? (
                <>
                  <label>Card number<input value={form.card} onChange={(e) => setForm({ ...form, card: fmtCard(e.target.value) })} placeholder="4242 4242 4242 4242" inputMode="numeric" /></label>
                  <div className="row2">
                    <label>Expiry<input value={form.exp} onChange={(e) => setForm({ ...form, exp: fmtExp(e.target.value) })} placeholder="MM/YY" /></label>
                    <label>CVC<input value={form.cvc} onChange={(e) => setForm({ ...form, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder="123" /></label>
                  </div>
                </>
              ) : (
                <p className="prose">You'll be redirected to your bank / device wallet to authorise {money(t.total)}. In this demo, payment is simulated and instantly authorised.</p>
              )}
              <p className="muted small">🔒 Simulated PCI-compliant gateway · 30-day price protection applies automatically.</p>
            </section>
          )}

          <div className="checkout__nav">
            {step > 0 ? <button className="btn btn--ghost" onClick={() => setStep(step - 1)}>← Back</button> : <Link to="/shop" className="btn btn--ghost">Continue shopping</Link>}
            {step < 2
              ? <button className="btn btn--big" onClick={() => { if (validStep()) setStep(step + 1) }}>Continue →</button>
              : <button className="btn btn--big" disabled={placing} onClick={place}>{placing ? 'Authorising payment…' : `Pay ${money(t.total)}`}</button>}
          </div>
        </div>

        <aside className="checkout__summary">
          <h3>Order summary</h3>
          <ul>
            {t.lines.map((l) => (
              <li key={l.productId + l.color}>
                <span className="thumb"><ProductImage id={l.productId} art={l.product.art} index={2} w={160} alt={l.product.title} /></span>
                <div><b>{l.product.title}</b><small>{l.color} × {l.qty}</small></div>
                <span>{money(l.product.price * l.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="sum__row"><span>Subtotal</span><span>{money(t.subtotal)}</span></div>
          {t.discount > 0 && <div className="sum__row"><span>Discount ({t.couponCode})</span><span className="accent">−{money(t.discount)}</span></div>}
          <div className="sum__row"><span>Shipping</span><span>{form.shipMethod === 'express' ? money(t.shipping + 900) : t.shipping === 0 ? 'Free' : money(t.shipping)}</span></div>
          <div className="sum__row"><span>Tax</span><span>{money(t.tax)}</span></div>
          <div className="sum__total"><span>Total</span><strong>{money(t.total + (form.shipMethod === 'express' ? 900 : 0))}</strong></div>
          <p className="muted small">100-night trial included on every line item.</p>
        </aside>
      </div>
    </div>
  )
}

const fmtCard = (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim()
const fmtExp = (v) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d }
