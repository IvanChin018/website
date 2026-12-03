// ─── Store engine: cart, orders, wishlist, reviews, persisted to localStorage ─
import { products } from '../data/catalog.js'

const KEY = 'monodesk.state.v1'

const listeners = new Set()
let state = load()

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return {
    cart: [], // { productId, qty, color }
    orders: [],
    wishlist: [],
    reviews: {}, // productId -> [review]
    newsletter: [],
    stockOverride: {}, // autonomous engine may adjust stock
    priceOverride: {}, // dynamic pricing decisions
    events: [], // analytics event log for the autonomy loop
    coupons: { WELCOME10: { pct: 10, minCents: 0 }, DESK25: { pct: 25, minCents: 20000 }, STYLE20: { pct: 20, minCents: 15000 } },
    appliedCoupon: null,
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {}
  listeners.forEach((fn) => fn())
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getState() {
  return state
}

export function resetStore() {
  localStorage.removeItem(KEY)
  state = load()
  save()
}

// ── Catalog helpers with overrides applied ──────────────────────────────────
export function getProduct(idOrHandle) {
  const p = products.find((x) => x.id === idOrHandle || x.handle === idOrHandle)
  if (!p) return null
  return hydrate(p)
}

export function getProducts() {
  return products.map(hydrate)
}

function hydrate(p) {
  const stock = state.stockOverride[p.id] ?? p.stock
  const price = state.priceOverride[p.id] ?? p.price
  return {
    ...p,
    price,
    stock,
    inStock: stock > 0,
    lowStock: stock > 0 && stock <= p.restockThreshold,
    soldOut: stock <= 0,
    marginPct: Math.round(((price - p.cost) / price) * 100),
  }
}

export function track(event, data = {}) {
  state.events.push({ t: Date.now(), event, ...data })
  if (state.events.length > 500) state.events = state.events.slice(-500)
  save()
}

// ── Cart ─────────────────────────────────────────────────────────────────────
export function addToCart(productId, qty = 1, color = null) {
  const p = getProduct(productId)
  if (!p || p.soldOut) return false
  const line = state.cart.find((l) => l.productId === productId && l.color === (color || p.colors[0].name))
  if (line) line.qty = Math.min(line.qty + qty, p.stock)
  else state.cart.push({ productId, qty, color: color || p.colors[0].name })
  track('add_to_cart', { id: productId, qty })
  save()
  return true
}

export function setQty(productId, color, qty) {
  const line = state.cart.find((l) => l.productId === productId && l.color === color)
  if (!line) return
  if (qty <= 0) state.cart = state.cart.filter((l) => l !== line)
  else line.qty = qty
  save()
}

export function removeFromCart(productId, color) {
  state.cart = state.cart.filter((l) => !(l.productId === productId && l.color === color))
  save()
}

export function clearCart() {
  state.cart = []
  state.appliedCoupon = null
  save()
}

export function cartLines() {
  return state.cart
    .map((l) => ({ ...l, product: getProduct(l.productId) }))
    .filter((l) => l.product)
}

export function cartCount() {
  return state.cart.reduce((n, l) => n + l.qty, 0)
}

export function cartTotals() {
  const lines = cartLines()
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0)
  const coupon = state.appliedCoupon && state.coupons[state.appliedCoupon] ? state.coupons[state.appliedCoupon] : null
  const discount = coupon && subtotal >= coupon.minCents ? Math.round((subtotal * coupon.pct) / 100) : 0
  const afterDiscount = subtotal - discount
  const shipping = afterDiscount >= 7500 || afterDiscount === 0 ? 0 : 600
  const tax = Math.round(afterDiscount * 0.08)
  return { lines, subtotal, discount, shipping, tax, total: afterDiscount + shipping + tax, couponCode: coupon ? state.appliedCoupon : null }
}

export function applyCoupon(code) {
  const c = (code || '').trim().toUpperCase()
  if (!state.coupons[c]) return { ok: false, msg: 'That code isn’t valid.' }
  const t = cartTotals()
  if (t.subtotal < state.coupons[c].minCents)
    return { ok: false, msg: `Requires a $${(state.coupons[c].minCents / 100).toFixed(0)}+ subtotal.` }
  state.appliedCoupon = c
  save()
  return { ok: true, msg: `${c} applied — ${state.coupons[c].pct}% off.` }
}

// ── Wishlist ─────────────────────────────────────────────────────────────────
export function toggleWish(productId) {
  state.wishlist = state.wishlist.includes(productId)
    ? state.wishlist.filter((x) => x !== productId)
    : [...state.wishlist, productId]
  save()
}

// ── Reviews ──────────────────────────────────────────────────────────────────
export function getReviews(productId) {
  const seed = SEED_REVIEWS.filter((r) => r.productId === productId)
  return [...(state.reviews[productId] || []), ...seed]
}

export function addReview(productId, review) {
  state.reviews[productId] = [{ ...review, date: new Date().toISOString().slice(0, 10), verified: false }, ...(state.reviews[productId] || [])]
  track('review_submitted', { id: productId, rating: review.rating })
  save()
}

import { reviewsSeed as SEED_REVIEWS } from '../data/catalog.js'

// ── Orders & fulfilment ──────────────────────────────────────────────────────
const CARRIERS = ['DHL GoGreen', 'UPS Carbon Neutral', 'PostNL']
const STATUSES = ['Payment authorised', 'Packing at bench', 'Handed to carrier', 'In transit', 'Delivered']

export function placeOrder(customer) {
  const t = cartTotals()
  if (!t.lines.length) return null
  const id = 'MD' + String(Date.now()).slice(-8)
  const now = Date.now()
  const order = {
    id,
    customer,
    lines: t.lines.map((l) => ({ productId: l.productId, title: l.product.title, handle: l.product.handle, color: l.color, qty: l.qty, unitPrice: l.product.price, image: l.product.art })),
    totals: { subtotal: t.subtotal, discount: t.discount, shipping: t.shipping, tax: t.tax, total: t.total },
    coupon: t.couponCode,
    createdAt: now,
    carrier: CARRIERS[Math.floor(Math.random() * CARRIERS.length)],
    tracking: '1Z' + String(Math.floor(Math.random() * 9e9)).padStart(10, '0'),
    statusIdx: 0,
    timeline: [{ label: 'Payment authorised', at: now }],
  }
  // decrement stock
  for (const l of t.lines) {
    const p = getProduct(l.productId)
    state.stockOverride[l.productId] = Math.max(0, p.stock - l.qty)
  }
  state.orders.unshift(order)
  track('order_placed', { id, value: t.total })
  state.cart = []
  state.appliedCoupon = null
  save()
  advanceOrders()
  return order
}

// Autonomous fulfilment simulation: orders progress over time
export function advanceOrders() {
  let changed = false
  const STEP = 45 * 1000 // 45s per stage in demo mode
  for (const o of state.orders) {
    const elapsed = Date.now() - o.createdAt
    const target = Math.min(STATUSES.length - 1, Math.floor(elapsed / STEP))
    while (o.statusIdx < target) {
      o.statusIdx += 1
      o.timeline.push({ label: STATUSES[o.statusIdx], at: o.createdAt + o.statusIdx * STEP })
      changed = true
    }
  }
  if (changed) save()
}

export function getOrder(id) {
  return state.orders.find((o) => o.id === id.toUpperCase()) || null
}

export function emailOrderReceipt(order) {
  // Simulated dispatch — recorded so the "inbox" is inspectable
  state.events.push({ t: Date.now(), event: 'email_sent', type: 'order_receipt', to: order.customer.email, order: order.id })
  save()
}

// ── Newsletter ───────────────────────────────────────────────────────────────
export function subscribeNewsletter(email) {
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, msg: 'Enter a valid email.' }
  if (!state.newsletter.includes(email)) state.newsletter.push(email)
  track('newsletter_signup', {})
  save()
  return { ok: true, msg: 'You’re in. 10% off with code WELCOME10.', coupon: 'WELCOME10' }
}

export const money = (cents) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(cents / 100) ? 0 : 2 })
