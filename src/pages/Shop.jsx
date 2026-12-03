import { useMemo, useState } from 'react'
import { useSearchParams, useParams, Link } from 'react-router-dom'
import { getProducts } from '../lib/store.js'
import { categories, collections } from '../data/catalog.js'
import { ProductCard } from '../components/ui.jsx'

const SORTS = [
  ['featured', 'Featured'],
  ['price-asc', 'Price: low → high'],
  ['price-desc', 'Price: high → low'],
  ['rating', 'Top rated'],
  ['newest', 'Most loved'],
]

export default function Shop({ scoped = false }) {
  const params = useParams()
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') || ''
  const [cat, setCat] = useState(sp.get('cat') || 'All')
  const [sort, setSort] = useState('featured')
  const [maxPrice, setMaxPrice] = useState(null)
  const [inStockOnly, setInStockOnly] = useState(false)

  const collection = scoped ? collections.find((c) => c.handle === params.handle) : null
  const base = useMemo(() => {
    let list = getProducts()
    if (collection) list = list.filter((p) => collection.ids.includes(p.id))
    if (q) {
      const s = q.toLowerCase()
      list = list.filter((p) => (p.title + ' ' + p.category + ' ' + p.tags.join(' ') + ' ' + p.seo + ' ' + p.description).toLowerCase().includes(s))
    }
    return list
  }, [q, collection?.handle])

  const ceiling = Math.max(...base.map((p) => p.price))
  const shown = base
    .filter((p) => (cat === 'All' ? true : p.category === cat))
    .filter((p) => (maxPrice ? p.price <= maxPrice : true))
    .filter((p) => (inStockOnly ? !p.soldOut : true))
    .sort((a, b) => {
      if (sort === 'price-asc') return a.price - b.price
      if (sort === 'price-desc') return b.price - a.price
      if (sort === 'rating') return b.rating - a.rating || b.reviewCount - a.reviewCount
      if (sort === 'newest') return b.reviewCount - a.reviewCount
      return (b.badge ? 1 : 0) - (a.badge ? 1 : 0)
    })

  return (
    <div className="page wrap">
      <div className="shop__head">
        <div>
          <h1>{collection ? collection.title : q ? `Search: “${q}”` : 'All equipment'}</h1>
          <p className="muted">{shown.length} {shown.length === 1 ? 'piece' : 'pieces'} · free shipping over $75 · 100-night trial</p>
        </div>
        {!scoped && (
          <div className="chips">
            {categories.map((c) => (
              <button key={c} className={`chip ${cat === c ? 'chip--on' : ''}`} onClick={() => setCat(c)}>{c}</button>
            ))}
            <button className={`chip ${cat === 'All' ? 'chip--on' : ''}`} onClick={() => setCat('All')}>All</button>
          </div>
        )}
      </div>

      <div className="shop__bar">
        <label>Sort
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="shop__price">Max ${(maxPrice ?? ceiling) / 100}
          <input type="range" min={2000} max={ceiling} step={500} value={maxPrice ?? ceiling} onChange={(e) => setMaxPrice(+e.target.value)} />
        </label>
        <label className="shop__stock">
          <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} /> In stock only
        </label>
        {(cat !== 'All' || maxPrice || inStockOnly || q) && (
          <button className="linkbtn" onClick={() => { setCat('All'); setMaxPrice(null); setInStockOnly(false); setSp({}) }}>Clear filters</button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="empty">
          <h3>Nothing matches — yet.</h3>
          <p>The engine restocks weekly. Try clearing filters or <Link to="/stylist">ask the AI stylist</Link> to build you a setup.</p>
        </div>
      ) : (
        <div className="grid grid--4">
          {shown.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  )
}
