import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { bundles } from '../data/catalog.js'
import { getProducts, getProduct, addToCart, money } from '../lib/store.js'
import ProductImage from '../components/ProductImage.jsx'
import { toast } from '../components/ui.jsx'
import { ProductCard } from '../components/ui.jsx'

export default function Bundles({ detail = false }) {
  const { handle } = useParams()
  const [, force] = useState(0)
  useEffect(() => force(() => {}), [])
  const all = getProducts()

  if (detail && handle) {
    const b = bundles.find((x) => x.handle === handle)
    if (!b) return <div className="page wrap empty"><h2>No such bundle.</h2><Link to="/bundles" className="btn">All bundles</Link></div>
    const items = b.items.map((id) => getProduct(id))
    const was = items.reduce((s, p) => s + p.price, 0)
    const now = Math.round(was * (1 - b.discountPct / 100))
    return (
      <div className="page wrap bundle-detail">
        <span className="eyebrow">Curated setup · −{b.discountPct}% as a set</span>
        <h1>{b.title}</h1>
        <p className="muted">{b.blurb}</p>
        <ul className="bundle-detail__items">
          {items.map((p, i) => (
            <li key={p.id}>
              <Link to={`/product/${p.handle}`}><ProductImage id={p.id} art={p.art} index={i} w={480} alt={p.title} /></Link>
              <div><Link to={`/product/${p.handle}`}><b>{p.title}</b></Link><small>{p.subtitle}</small></div>
              <span className="price"><s>{money(p.price)}</s></span>
            </li>
          ))}
        </ul>
        <div className="bundle-detail__buy">
          <div className="price big">{money(now)} <s>{money(was)}</s> <em>You save {money(was - now)}</em></div>
          <button className="btn btn--big" onClick={() => { items.forEach((p) => addToCart(p.id)); toast(`${b.title} added to bag`) }}>Add the whole setup</button>
        </div>
      </div>
    )
  }

  return (
    <div className="page wrap">
      <div className="shop__head">
        <div>
          <h1>Bundles & setups</h1>
          <p className="muted">Pairs the affinity graph found people actually buy together — priced below sum-of-parts.</p>
        </div>
      </div>
      <div className="grid grid--3">
        {bundles.map((b) => {
          const items = b.items.map((id) => getProduct(id))
          const was = items.reduce((s, p) => s + p.price, 0)
          return (
            <Link to={`/bundles/${b.handle}`} key={b.handle} className="bundlecard">
              <div className="bundlecard__art">{items.map((p, i) => <ProductImage key={p.id} id={p.id} art={p.art} index={i} w={480} alt={p.title} />)}</div>
              <h3>{b.title}</h3>
              <p>{b.blurb}</p>
              <span className="price">{money(Math.round(was * (1 - b.discountPct / 100)))} <s>{money(was)}</s> <em>−{b.discountPct}%</em></span>
            </Link>
          )
        })}
      </div>
      <section className="sec">
        <div className="sec__head"><h2>Or build your own with the stylist</h2></div>
        <Link to="/stylist" className="btn btn--big">Launch AI Desk Stylist →</Link>
      </section>
    </div>
  )
}
