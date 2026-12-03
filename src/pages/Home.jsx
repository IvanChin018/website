import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getProducts, subscribe, money } from '../lib/store.js'
import { collections, bundles } from '../data/catalog.js'
import { editorial } from '../data/images.js'
import { trendingIds } from '../ai/agent.js'
import { ProductCard } from '../components/ui.jsx'
import ProductImage from '../components/ProductImage.jsx'

export default function Home() {
  const [, force] = useState(0)
  useEffect(() => subscribe(() => force((n) => n + 1)), [])
  const all = getProducts()
  const byId = Object.fromEntries(all.map((p) => [p.id, p]))
  const trending = trendingIds(4).map((id) => byId[id]).filter(Boolean)
  const hero = byId['mdsk-001']
  const sale = all.filter((p) => p.compareAt && p.compareAt > p.price).slice(0, 4)

  return (
    <div className="page">
      <div className="ann">Autumn restock live · Free shipping over $75 · <b>100-night trial</b> on every object</div>

      {/* ── Press marquee ── */}
      <section className="press" aria-label="As seen in">
        <div className="press__track">
          {[0, 1].map((k) => (
            <span key={k} style={{ display: 'inline-flex', gap: 64 }}>
              <span><b>Monocle</b></span><span><i>Kinfolk</i></span><span><b>Wallpaper*</b></span><span>The Verge</span><span><i>Dezeen</i></span><span>Fast Company</span><span><b>GQ</b></span><span>Domus</span>
            </span>
          ))}
        </div>
      </section>

      {/* ── Hero ── */}
      <section className="hero wrap">
        <div className="hero__copy">
          <span className="eyebrow">Minimal desk equipment · est. 2023</span>
          <h1>Your desk,<br />quietly upgraded.</h1>
          <p>Twelve objects. No branding, no clutter — leather, stone, brass and aluminium, chosen because they age well and work better. The store that sells them runs itself.</p>
          <div className="hero__cta">
            <Link to="/shop" className="btn btn--big">Shop the collection</Link>
            <Link to="/stylist" className="btn btn--ghost btn--big">Try the AI stylist →</Link>
          </div>
          <ul className="hero__trust">
            <li><b>4.8★</b><span>2,600+ verified desks</span></li>
            <li><b>100 nights</b><span>trial on everything</span></li>
            <li><b>Free</b><span>carbon-neutral shipping $75+</span></li>
          </ul>
        </div>
        <div className="hero__art">
          <ProductImage id={hero.id} art={hero.art} index={0} w={1200} eager alt={hero.title} />
          <div className="hero__tag">{hero.title} · {money(hero.price)}</div>
        </div>
      </section>

      {/* ── Collections ── */}
      <section className="wrap sec">
        <div className="sec__head"><h2>Collections</h2><Link to="/shop">All products →</Link></div>
        <div className="cols">
          {collections.map((c, i) => {
            const ps = c.ids.map((id) => byId[id])
            return (
              <Link key={c.handle} to={`/collections/${c.handle}`} className={`col col--${i % 3}`}>
                <div className="col__art"><img className="col__photo" src={editorial.collection[c.handle]} alt={c.title} loading="lazy" /></div>
                <h3>{c.title}</h3>
                <p>{ps.length} pieces</p>
              </Link>
            )
          })}
        </div>
      </section>

            {/* ── Editorial: materials ── */}
      <section className="wrap sec">
        <div className="editorial reveal">
          <div className="editorial__img"><img src={editorial.craft} alt="Hands working leather in the MONODESK studio" loading="lazy" /></div>
          <div className="editorial__copy">
            <span className="eyebrow">The making of</span>
            <h2>Four materials. Nothing they can't justify.</h2>
            <p>Full-grain leather from a family tannery in Tuscany. Honed basalt from a quarry we visit twice a year. Solid brass that dulls beautifully. CNC-machined aluminium, deburred by hand. Every object must earn its material — or it doesn't ship.</p>
            <Link to="/about" className="linkbtn">Read the standards →</Link>
          </div>
        </div>
      </section>

      {/* ── Trending (live-ranked by the ops engine) ── */}
      <section className="wrap sec">
        <div className="sec__head">
          <h2>Trending right now <span className="live-dot" title="Ranked live by the autonomous engine">⌁ live</span></h2>
          <Link to="/ops">See how it's ranked →</Link>
        </div>
        <div className="grid grid--4">{trending.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </section>

      {/* ── On sale ── */}
      {sale.length > 0 && (
        <section className="wrap sec">
          <div className="sec__head"><h2>Currently reduced</h2><span className="chip chip--sale">priced by the demand engine</span></div>
          <div className="grid grid--4">{sale.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}

      {/* ── Bundles strip ── */}
      <section className="wrap sec">
        <div className="sec__head"><h2>Complete setups</h2><Link to="/bundles">All bundles →</Link></div>
        <div className="grid grid--3">
          {bundles.map((b) => {
            const items = b.items.map((id) => byId[id])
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
      </section>

      {/* ── Ethic band ── */}
      <section className="band">
        <div className="wrap band__grid">
          <div><h3>Materials that keep their promises</h3><p>Vegetable-tanned leather, honed basalt, milled brass, CNC aluminium. We pick what ages, not what ships.</p></div>
          <div><h3>The store runs itself</h3><p>An autonomous engine watches stock, adjusts prices within margin floors, raises purchase orders and emails you only when it genuinely helps.</p><Link to="/ops" className="btn btn--ghost">Open the operations console</Link></div>
          <div><h3>Buy once, repair forever</h3><p>100-night trials, lifetime repairs on natural materials, and a 3-year warranty on anything with a current running through it.</p></div>
        </div>
      </section>

      {/* ── Reviews marquee ── */}
      <section className="wrap sec">
        <div className="sec__head"><h2>From real desks</h2><Link to="/shop">Find your piece →</Link></div>
        <div className="quotes">
          {[
            ['“Keys are quieter, coffee rings hide in the patina — guests always ask about it.”', 'Elena M. · Atlas Desk Mat'],
            ['“This thing is a brick in the best way. Zero wobble, finally.”', 'Priya S. · Orbit Laptop Stand'],
            ['“Out-of-box it beats boards twice the price. Thock, achieved.”', 'Yuki H. · Monolith Keyboard'],
          ].map(([q, a]) => (
            <figure key={a}><blockquote>{q}</blockquote><figcaption>{a} <span>✓ Verified buyer</span></figcaption></figure>
          ))}
        </div>
      </section>
    
      {/* ── Customer story ── */}
      <section className="wrap sec">
        <div className="bigquote">
          <img className="bg" src={editorial.quoteBg} alt="" loading="lazy" />
          <blockquote>“Six months in and my desk finally feels like a place I think better at. The mat has aged into something I'd hate to replace.”</blockquote>
          <cite>— Marta L. · Verified buyer · Rotterdam</cite>
        </div>
      </section>

    </div>
  )
}
