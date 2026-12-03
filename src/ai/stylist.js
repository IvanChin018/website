// ─── AI Desk Stylist: on-device recommender ─────────────────────────────────
// Scores every product against the shopper's answers (personality vectors,
// budget, must-haves) plus purchase-affinity graph data, then assembles a
// complete setup: foundation first, then complementary layers.

import { getProducts } from '../lib/store.js'

export const QUESTIONS = [
  {
    id: 'vibe',
    q: 'How should your desk feel?',
    options: [
      { label: 'Warm & organic', v: { warmth: 1, order: 0.5, tech: 0.2 } },
      { label: 'Precise & technical', v: { warmth: 0.2, order: 0.6, tech: 1 } },
      { label: 'Calm & orderly', v: { warmth: 0.5, order: 1, tech: 0.3 } },
    ],
  },
  {
    id: 'hours',
    q: 'Hours at the desk per day?',
    options: [
      { label: 'Under 4', boost: {} },
      { label: '4–8', boost: { Ergonomics: 1.2, Lighting: 1.15 } },
      { label: '8+', boost: { Ergonomics: 1.5, Lighting: 1.4, Input: 1.3, 'Desk Mats': 1.2 } },
    ],
  },
  {
    id: 'gear',
    q: 'What lives on your desk today?',
    multi: true,
    options: [
      { label: 'Laptop only', boost: { Ergonomics: 1.3, Power: 1.2 } },
      { label: 'External monitor', boost: { Ergonomics: 1.4, Storage: 1.1 } },
      { label: 'Headphones', boost: { Organization: 1.25 } },
      { label: 'Notebooks & pen', boost: { Paper: 1.4, Organization: 1.1 } },
    ],
  },
  {
    id: 'clutter',
    q: 'Be honest — cable situation?',
    options: [
      { label: 'Zen', boost: {} },
      { label: 'Manageable chaos', boost: { Organization: 1.5, Power: 1.2 } },
      { label: 'Behind the desk is a forest', boost: { Organization: 1.9, Power: 1.4 } },
    ],
  },
  {
    id: 'budget',
    q: 'Budget for the full setup?',
    options: [
      { label: 'Around $150', budget: 15000 },
      { label: 'Around $300', budget: 30000 },
      { label: 'Around $500', budget: 50000 },
      { label: 'No ceiling — build the best', budget: 100000 },
    ],
  },
]

const dist = (a, b) => Math.abs(a.warmth - b.warmth) + Math.abs(a.order - b.order) + Math.abs(a.tech - b.tech)

export function recommend(answers) {
  const vibe = answers.vibe?.v || { warmth: 0.5, order: 0.7, tech: 0.5 }
  const boosts = {}
  let budget = 30000
  for (const key of ['hours', 'gear', 'clutter']) {
    const sel = answers[key]
    const list = Array.isArray(sel) ? sel : sel ? [sel] : []
    for (const opt of list) {
      for (const [cat, w] of Object.entries(opt.boost || {})) boosts[cat] = (boosts[cat] || 1) * w
      if (opt.budget) budget = opt.budget
    }
  }

  const pool = getProducts().filter((p) => !p.soldOut)
  const scored = pool.map((p) => {
    const similarity = 1 - dist(p.personality, vibe) / 3 // 0..1
    const catBoost = boosts[p.category] || 1
    const social = (p.rating / 5) * 0.5 + Math.min(p.reviewCount, 500) / 500 * 0.5
    return { p, score: similarity * 2.2 * catBoost + social * 0.8 }
  })
  scored.sort((a, b) => b.score - a.score)

  // Assemble: one anchor (highest score), then affinity-complementary picks in
  // distinct categories until budget exhausted.
  const setup = []
  let spent = 0
  const usedCats = new Set()
  const tryPush = (p) => {
    if (setup.some((s) => s.id === p.id)) return false
    if (spent + p.price > budget && setup.length >= 2) return false
    if (usedCats.has(p.category) && setup.length < 3) return false
    setup.push(p); spent += p.price; usedCats.add(p.category)
    return true
  }
  const anchor = scored[0].p
  tryPush(anchor)
  // prefer affinity partners of the anchor
  const partners = (anchor.aff || []).map((id) => pool.find((x) => x.id === id)).filter(Boolean)
  partners.forEach((p) => setup.length < 4 && tryPush(p))
  scored.forEach(({ p }) => setup.length < 4 && tryPush(p))

  const reasons = setup.map((p) => reasonFor(p, vibe, boosts, anchor))
  const remaining = Math.max(0, budget - spent)

  return {
    setup,
    reasons,
    spent,
    budget,
    remaining,
    headline: headlineFor(vibe),
    upgradeId: scored.find(({ p }) => !setup.includes(p) && p.price <= remaining * 1.6)?.p?.id || null,
  }
}

function reasonFor(p, vibe, boosts, anchor) {
  const bits = []
  if (p.personality.warmth > 0.7 && vibe.warmth > 0.6) bits.push('its warm materials match the feel you described')
  if (p.personality.tech > 0.7 && vibe.tech > 0.6) bits.push('it keeps up with a technical setup')
  if (p.personality.order > 0.7 && vibe.order > 0.6) bits.push('it brings quiet order to the surface')
  if ((boosts[p.category] || 1) > 1.2) bits.push(`your ${p.category.toLowerCase()} needs made it a priority`)
  if (anchor && anchor.aff.includes(p.id)) bits.push(`it pairs with the ${anchor.title} in real customer setups`)
  if (!bits.length) bits.push('it has an exceptional rating from verified desks')
  return bits.join(', ')
}

function headlineFor(vibe) {
  if (vibe.tech >= 0.8) return 'The Precision Build'
  if (vibe.warmth >= 0.8) return 'The Warm Minimalist'
  if (vibe.order >= 0.8) return 'The Quiet Order'
  return 'Your Balanced Setup'
}

// ─── Support chatbot knowledge base ─────────────────────────────────────────
import { faqs } from '../data/catalog.js'

export function chatReply(text, ctx = {}) {
  const t = text.toLowerCase()
  const productsHit = getProducts().filter((p) => t.includes(p.title.split(' ')[1]?.toLowerCase() || '\u0000') || t.includes(p.category.toLowerCase()))

  if (/hi|hello|hey/.test(t) && t.length < 12)
    return "Hi — I'm Mono, the store concierge. Ask me about shipping, returns, stock, or tell me how you work and I'll suggest a setup."
  if (/ship|deliver|arrive|tracking/.test(t))
    return 'Orders before 2pm ship same-day, carbon-neutral and free over $75. Tracking lands in your email, and you can follow any order live on its status page.'
  if (/return|refund|trial|exchange/.test(t))
    return 'Every piece gets a 100-night trial at your real desk. Not better than what you had? Full refund, and we cover return shipping over $50.'
  if (/warrant|broken|repair|damage/.test(t))
    return 'Electronics carry a 3-year warranty (advance replacement in year one). Leather, wood, brass and stone come with lifetime repairs — send it back anytime.'
  if (/discount|coupon|code|cheap|sale/.test(t))
    return 'Join the newsletter for WELCOME10. Orders over $200 respond well to DESK25, and setups built with the AI stylist unlock STYLE20.'
  if (/recommend|suggest|gift|starter|setup|build/.test(t)) {
    const rec = recommend(ctx.answers || { hours: QUESTIONS[1].options[2], vibe: QUESTIONS[0].options[0], clutter: QUESTIONS[3].options[1], budget: QUESTIONS[4].options[1] })
    return `Based on how people with similar desks buy, start with the ${rec.setup[0].title}${rec.setup[1] ? `, add the ${rec.setup[1].title},` : ''} and finish with the ${rec.setup[rec.setup.length - 1].title}. Want links? Just ask for “show me”.`
  }
  if (productsHit.length) {
    const p = productsHit[0]
    return `The ${p.title} (${p.subtitle}) is $${(p.price / 100).toFixed(0)} — ${p.stock > 0 ? `${p.stock} in stock, ships today` : 'restocking this week'} with a ${p.rating}★ from ${p.reviewCount} owners. Shall I open its page?`
  }
  const faq = faqs.find((f) => f.q.toLowerCase().split(' ').some((w) => w.length > 4 && t.includes(w)))
  if (faq) return faq.a
  return "I can help with shipping, returns, warranties, stock questions, or building a whole setup on a budget — which sounds good?"
}
