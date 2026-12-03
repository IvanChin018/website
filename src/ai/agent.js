// ─── AUTONOMOUS OPERATIONS ENGINE ────────────────────────────────────────────
// A continuously-running agent loop (like a headless commerce ops team) that:
//  1. INVENTORY  — monitors stock vs. sell-through velocity, auto-raises POs
//                  (purchase orders), restocks, and flags supply risk.
//  2. PRICING    — dynamic price decisions: nudges prices on slow movers,
//                  protects margin on fast movers, respects floor = cost×1.35.
//  3. MARKETING  — detects cart-abandonment & wishlist signals and dispatches
//                  simulated lifecycle emails with personalised coupons.
//  4. Curation   — re-ranks homepage "Trending" using live event analytics.
// Every decision is logged to an inspectable operations ledger.

import { getState, getProducts, track, subscribe } from '../lib/store.js'
import { products as base } from '../data/catalog.js'

const TICK_MS = 8000
const HISTORY_KEY = 'monodesk.agent.v1'

let history = loadHistory()
let timer = null
let tickCount = 0

function loadHistory() {
  try { return JSON.parse(sessionStorage.getItem(HISTORY_KEY)) || { log: [], pos: [], emails: [] } } catch { return { log: [], pos: [], emails: [] } }
}
function saveHistory() {
  try { sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history)) } catch {}
}

function log(domain, message, data = {}) {
  history.log.unshift({ t: Date.now(), domain, message, data })
  if (history.log.length > 120) history.log.length = 120
  saveHistory()
  notify()
}

const listeners = new Set()
export function onAgentUpdate(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function notify() { listeners.forEach((f) => f(snapshot())) }

export function snapshot() {
  return {
    running: !!timer,
    ticks: tickCount,
    uptimeSince: history.startedAt,
    log: history.log,
    pos: history.pos,
    emails: history.emails,
  }
}

// ── 1. Inventory autonomy ───────────────────────────────────────────────────
function runInventoryPass(state) {
  for (const bp of base) {
    const cur = state.stockOverride[bp.id] ?? bp.stock
    const daysCover = cur / Math.max(0.2, bp.dailyVelocity)
    if (cur === 0) {
      // Emergency replenishment
      const qty = Math.ceil(bp.dailyVelocity * 21)
      raisePO(state, bp, qty, 'stockout — emergency PO raised')
      state.stockOverride[bp.id] = cur + qty // arrives instantly in demo mode
      log('inventory', `Stockout on ${bp.title}: emergency PO #${qty} units raised & received`, { id: bp.id, qty })
    } else if (daysCover < 7 && !pendingPOFor(bp.id)) {
      const qty = Math.ceil(bp.dailyVelocity * 21 - cur)
      raisePO(state, bp, qty, 'cover below 7 days')
      log('inventory', `${bp.title}: ${daysCover.toFixed(1)} days cover → reorder ${qty} units (lead-time aware)`, { id: bp.id, qty, daysCover })
    } else if (daysCover > 90 && cur > bp.restockThreshold * 3) {
      log('inventory', `${bp.title}: overstock (${Math.round(daysCover)}d cover) → flagged for promo push`, { id: bp.id })
      state._promoPush = state._promoPush || {}
      state._promoPush[bp.id] = true
    }
  }
}

function pendingPOFor(id) {
  return history.pos.some((po) => po.id === id && po.status !== 'received')
}

function raisePO(state, bp, qty, reason) {
  const po = {
    no: 'PO-' + String(Date.now()).slice(-6),
    id: bp.id, title: bp.title, qty, unitCost: bp.cost, total: qty * bp.cost,
    reason, status: 'received', at: Date.now(), etaDays: 0,
  }
  history.pos.unshift(po)
  if (history.pos.length > 40) history.pos.length = 40
  saveHistory()
}

// ── 2. Dynamic pricing autonomy ─────────────────────────────────────────────
function runPricingPass(state) {
  const recent = state.events.filter((e) => e.event === 'add_to_cart' && Date.now() - e.t < 5 * 60 * 1000)
  const clicks = {}
  recent.forEach((e) => (clicks[e.id] = (clicks[e.id] || 0) + 1))

  for (const bp of base) {
    const cur = state.priceOverride[bp.id] ?? bp.price
    const floor = Math.round(bp.cost * 1.35)
    const ceiling = Math.round(bp.price * 1.12)
    const demand = (clicks[bp.id] || 0) + bp.dailyVelocity
    const stock = state.stockOverride[bp.id] ?? bp.stock
    const overstock = stock / Math.max(0.2, bp.dailyVelocity) > 60

    let next = cur
    if (demand >= 6 && cur < ceiling) next = Math.min(ceiling, cur + 100)       // strong demand → small lift
    else if (demand <= 1 && overstock && cur > floor) next = Math.max(floor, cur - 150) // slow + heavy stock → markdown
    else if ((state._promoPush || {})[bp.id] && cur > floor) next = Math.max(floor, cur - 100)

    if (next !== cur) {
      state.priceOverride[bp.id] = next
      log('pricing', `${bp.title}: ${cur < next ? '▲' : '▼'} ${(Math.abs(next - cur) / 100).toFixed(2)} — demand ${demand.toFixed(1)}/day, cover ${Math.round(stock / Math.max(0.2, bp.dailyVelocity))}d, floor $${(floor / 100).toFixed(0)}`, { id: bp.id, from: cur, to: next })
    }
  }
}

// ── 3. Lifecycle marketing autonomy ─────────────────────────────────────────
function runMarketingPass(state) {
  const now = Date.now()
  // Cart abandonment: items sitting > 60s in demo time without order
  for (const line of state.cart) {
    const ev = [...state.events].reverse().find((e) => e.event === 'add_to_cart' && e.id === line.productId)
    if (!ev) continue
    const age = now - ev.t
    const already = history.emails.some((m) => m.meta.cartItem === line.productId && m.kind === 'abandon')
    if (age > 60_000 && !already) {
      const p = base.find((b) => b.id === line.productId)
      sendEmail(state, {
        kind: 'abandon',
        to: state.newsletter[state.newsletter.length - 1] || 'guest@monodesk.shop',
        subject: `Still thinking about the ${p.title}? Here's 10% to decide.`,
        body: `Your ${p.title} is saved in your cart. Complete checkout within 48h with code WELCOME10.`,
        meta: { cartItem: line.productId },
      })
      log('marketing', `Abandonment email sent for ${p.title} (cart idle ${Math.round(age / 1000)}s)`, { id: line.productId })
    }
  }
  // Wishlist back-in-stock / nudge
  for (const wid of state.wishlist) {
    const p = base.find((b) => b.id === wid)
    const stock = state.stockOverride[wid] ?? p.stock
    const already = history.emails.some((m) => m.meta.wish === wid)
    if (!already && stock > 0) {
      sendEmail(state, {
        kind: 'wishlist',
        to: state.newsletter[state.newsletter.length - 1] || 'guest@monodesk.shop',
        subject: `${p.title} is ready when you are`,
        body: `The ${p.title} on your wishlist has ${stock} units left. 100-night trial included.`,
        meta: { wish: wid },
      })
      log('marketing', `Wishlist nudge sent for ${p.title}`, { id: wid })
    }
  }
  // Post-delivery review request
  for (const o of state.orders) {
    if (o.statusIdx >= 4) {
      const already = history.emails.some((m) => m.meta.order === o.id)
      if (!already) {
        sendEmail(state, {
          kind: 'review_request',
          to: o.customer.email,
          subject: `How is the setup? Two taps to review order ${o.id}`,
          body: 'Your order was delivered. Share how it lives on your desk — reviews keep our sourcing honest.',
          meta: { order: o.id },
        })
        log('marketing', `Review-request email sent for delivered order ${o.id}`, { order: o.id })
      }
    }
  }
}

function sendEmail(state, mail) {
  history.emails.unshift({ ...mail, at: Date.now() })
  if (history.emails.length > 30) history.emails.length = 30
  state.events.push({ t: Date.now(), event: 'email_sent', type: mail.kind, to: mail.to })
  saveHistory()
}

// ── 4. Trending curation from live analytics ────────────────────────────────
export function trendingIds(n = 4) {
  const state = getState()
  const scores = {}
  for (const e of state.events) {
    if (Date.now() - e.t > 30 * 60 * 1000) continue
    if (e.event === 'add_to_cart') scores[e.id] = (scores[e.id] || 0) + 3
    if (e.event === 'product_view') scores[e.id] = (scores[e.id] || 0) + 1
    if (e.event === 'order_placed') scores[e.id] = (scores[e.id] || 0) + 5
  }
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]).map(([id]) => id)
  const fallback = ['mdsk-001', 'mdsk-006', 'mdsk-012', 'mdsk-004']
  const out = [...ranked]
  for (const f of fallback) if (!out.includes(f)) out.push(f)
  return out.slice(0, n)
}

// ── Loop control ────────────────────────────────────────────────────────────
export function startAgent() {
  if (timer) return
  history.startedAt = history.startedAt || Date.now()
  timer = setInterval(() => {
    tickCount += 1
    const state = getState()
    runInventoryPass(state)
    runPricingPass(state)
    runMarketingPass(state)
    // persist any override mutations
    track('agent_tick', {})
  }, TICK_MS)
  log('system', 'Autonomous operations engine online — inventory, pricing & lifecycle marketing loops engaged')
  notify()
}

export function stopAgent() {
  clearInterval(timer)
  timer = null
  log('system', 'Engine paused by operator')
  notify()
}

export function isRunning() { return !!timer }

export function tickOnce() {
  const state = getState()
  runInventoryPass(state); runPricingPass(state); runMarketingPass(state)
  tickCount += 1; saveHistory(); notify()
}

// boot automatically
if (typeof window !== 'undefined') {
  subscribe(() => {}) // ensure store module initialised
  startAgent()
}
