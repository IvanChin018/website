import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { onAgentUpdate, snapshot, startAgent, stopAgent, tickOnce } from '../ai/agent.js'
import { getProducts, getState, money } from '../lib/store.js'

export default function Ops() {
  const [snap, setSnap] = useState(snapshot())
  useEffect(() => onAgentUpdate(setSnap), [])
  const state = getState()
  const ps = getProducts()

  const revenue = state.orders.reduce((s, o) => s + o.totals.total, 0)
  const unitsSold = state.orders.reduce((s, o) => s + o.lines.reduce((n, l) => n + l.qty, 0), 0)
  const inventoryValue = ps.reduce((s, p) => s + p.cost * p.stock, 0)
  const avgMargin = Math.round(ps.reduce((s, p) => s + p.marginPct, 0) / ps.length)
  const lowStock = ps.filter((p) => p.lowStock || p.soldOut)
  const views = state.events.filter((e) => e.event === 'product_view').length
  const conv = state.events.filter((e) => e.event === 'add_to_cart').length

  return (
    <div className="page wrap ops">
      <div className="ops__head">
        <div>
          <span className="eyebrow">Autonomous operations console</span>
          <h1>The store, running itself ⌁</h1>
          <p className="muted">A single agent loop ticks every 8 seconds across four domains — inventory, pricing, lifecycle marketing and merchandising. Every decision is logged here, unredacted.</p>
        </div>
        <div className="ops__ctl">
          <span className={`pulse ${snap.running ? 'on' : ''}`}>{snap.running ? '● engine online' : '○ paused'}</span>
          <button className="btn btn--small" onClick={() => (snap.running ? stopAgent() : startAgent())}>{snap.running ? 'Pause' : 'Resume'}</button>
          <button className="btn btn--small btn--ghost" onClick={tickOnce}>Force tick</button>
        </div>
      </div>

      <div className="kpis">
        <Kpi k="Revenue booked" v={money(revenue)} s={`${state.orders.length} orders · ${unitsSold} units`} />
        <Kpi k="Inventory at cost" v={money(inventoryValue)} s={`${ps.reduce((n, p) => n + p.stock, 0)} units on hand`} />
        <Kpi k="Avg gross margin" v={avgMargin + '%'} s="floor enforced at cost × 1.35" />
        <Kpi k="Funnel (session)" v={`${views}→${conv}`} s="views → add-to-cart" />
        <Kpi k="Engine ticks" v={snap.ticks} s={`uptime since ${snap.uptimeSince ? new Date(snap.uptimeSince).toLocaleTimeString() : '—'}`} />
        <Kpi k="Open alerts" v={lowStock.length} s={lowStock.length ? lowStock.map((p) => p.title.split(' ')[0]).join(', ') : 'all healthy'} warn={lowStock.length > 0} />
      </div>

      <div className="ops__grid">
        <section className="panel">
          <h2>Decision ledger</h2>
          <ul className="ledger">
            {snap.log.length === 0 && <li className="muted">No decisions yet — the engine wakes within ~8s of page load.</li>}
            {snap.log.map((l, i) => (
              <li key={i}>
                <span className={`tag tag--${l.domain}`}>{l.domain}</span>
                <p>{l.message}</p>
                <time>{new Date(l.t).toLocaleTimeString()}</time>
              </li>
            ))}
          </ul>
        </section>

        <div className="ops__side">
          <section className="panel">
            <h2>Purchase orders raised</h2>
            {snap.pos.length === 0 ? <p className="muted small">None needed — cover is healthy everywhere.</p> : (
              <table className="tbl"><thead><tr><th>PO</th><th>Item</th><th>Qty</th><th>Reason</th></tr></thead>
                <tbody>{snap.pos.map((po) => <tr key={po.no}><td>{po.no}</td><td>{po.title}</td><td>{po.qty}</td><td className="muted">{po.reason}</td></tr>)}</tbody>
              </table>
            )}
          </section>

          <section className="panel">
            <h2>Lifecycle emails dispatched</h2>
            {snap.emails.length === 0 ? <p className="muted small">Quiet inbox — no triggers fired yet. Add something to your bag and wait a minute…</p> : (
              <ul className="mails">
                {snap.emails.map((m, i) => (
                  <li key={i}><span className={`tag tag--${m.kind === 'abandon' ? 'marketing' : 'system'}`}>{m.kind}</span><b>{m.subject}</b><small>to {m.to} · {new Date(m.at).toLocaleTimeString()}</small></li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="panel">
        <h2>Live catalog telemetry</h2>
        <table className="tbl">
          <thead><tr><th>Product</th><th>Price</th><th>Cost</th><th>Margin</th><th>Stock</th><th>Days cover</th><th>Status</th></tr></thead>
          <tbody>
            {ps.map((p) => {
              const cover = Math.round(p.stock / Math.max(0.2, p.dailyVelocity))
              return (
                <tr key={p.id}>
                  <td><Link to={`/product/${p.handle}`}>{p.title}</Link></td>
                  <td>{money(p.price)}{state.priceOverride[p.id] && <em className="adj">engine-adjusted</em>}</td>
                  <td>{money(p.cost)}</td>
                  <td className={p.marginPct < 45 ? 'warn' : 'good'}>{p.marginPct}%</td>
                  <td>{p.stock}</td>
                  <td>{cover}d</td>
                  <td>{p.soldOut ? <span className="st st--out">stockout → auto-PO</span> : p.lowStock ? <span className="st st--low">reorder point hit</span> : cover > 90 ? <span className="st st--over">overstock → promo push</span> : <span className="st st--ok">healthy</span>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
    </div>
  )
}

const Kpi = ({ k, v, s, warn }) => (
  <div className={`kpi ${warn ? 'kpi--warn' : ''}`}><span>{k}</span><b>{v}</b><small>{s}</small></div>
)
