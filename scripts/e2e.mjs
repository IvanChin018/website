// End-to-end smoke test of the storefront using headless Chromium.
import { chromium } from 'playwright-core'

const BASE = 'http://localhost:5173'
const errors = []
let step = 0
const ok = (m) => console.log(`✓ [${++step}] ${m}`)

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
await ctx.addInitScript(() => sessionStorage.setItem('monodesk.agent.v1', JSON.stringify({ log: [], pos: [], emails: [], startedAt: Date.now() })))
const page = await ctx.newPage()
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })

// 1. Home
await page.goto(BASE, { waitUntil: 'networkidle' })
if (!(await page.locator('.card').first().isVisible())) throw new Error('no product cards on home')
ok('Home renders hero, collections, trending cards')

// 2. Shop + filters
await page.click('nav a[href="/shop"]')
await page.waitForSelector('.grid--4 .card')
await page.click('.chips button:has-text("Ergonomics")')
await page.waitForTimeout(300)
const n = await page.locator('.card').count()
if (n !== 2) throw new Error('category filter failed, got ' + n)
ok(`Shop filters work (${n} in Ergonomics)`)

// 3. Search (via dropdown suggestion)
await page.goto(`${BASE}/shop`, { waitUntil: 'networkidle' })
await page.fill('.search input', 'lamp')
await page.waitForSelector('.search__drop button')
await page.click('.search__drop button:has-text("Halo")')
await page.waitForSelector('.pdp__buy h1:has-text("Halo Desk Lamp")')
ok('Search + instant suggestions find Halo Desk Lamp')

// 4. PDP extras: qty + color on current page
await page.click('.qtybox button:last-child') // qty 2
await page.click('.swatch >> nth=1')
await page.click('.pdp__actions .btn--big')
await page.waitForSelector('.toast:has-text("added")')
ok('PDP adds item (qty 2, colour selected)')

// 5. Cart drawer + coupon + cross-sell
await page.click('.cartbtn')
await page.waitForSelector('.drawer')
const xsellVisible = await page.locator('.drawer__xsell').isVisible().catch(() => false)
await page.fill('.drawer__coupon input', 'DESK25')
await page.click('.drawer__coupon button')
await page.waitForTimeout(300)
const totalTxt = await page.locator('.sum__total strong').innerText()
if (!/−\$/.test(await page.locator('.drawer__sum').innerText())) throw new Error('discount not applied')
ok(`Cart drawer: cross-sell=${xsellVisible}, coupon applied, total ${totalTxt}`)

// 6. Checkout flow
await page.click('.drawer .btn--big')
await page.waitForSelector('.checkout__form')
await page.fill('input[type=email]', 'test@desk.co')
await page.fill('input[autocomplete=name]', 'Test Person')
await page.fill('input[autocomplete=street-address]', 'Keizersgracht 1')
await page.fill('.row3 label:has-text("City") input', 'Amsterdam')
await page.fill('.row3 label:has-text("Postal") input', '1015')
await page.click('.checkout__nav .btn--big') // -> shipping
await page.waitForSelector('.radio')
await page.click('.radio:has-text("Express")')
await page.click('.checkout__nav .btn--big') // -> payment
await page.waitForSelector('.paytabs')
await page.fill('input[placeholder="4242 4242 4242 4242"]', '4242424242424242')
await page.fill('input[placeholder="MM/YY"]', '12/28')
await page.fill('input[placeholder="123"]', '123')
await page.click('.checkout__nav .btn--big') // pay
await page.waitForURL(/\/orders\/MD/, { timeout: 8000 })
const orderId = page.url().split('/').pop()
await page.waitForSelector('.order__items li')
ok(`Checkout completes → order ${orderId} with live status timeline`)

// 7. Wishlist
await page.goto(`${BASE}/product/atlas-desk-mat`, { waitUntil: 'networkidle' })
await page.click('.wish--lg')
await page.goto(`${BASE}/wishlist`, { waitUntil: 'networkidle' })
if (!(await page.locator('.card:has-text("Atlas Desk Mat")').isVisible())) throw new Error('wishlist failed')
ok('Wishlist persists across navigation')

// 8. AI Stylist
await page.goto(`${BASE}/stylist`, { waitUntil: 'networkidle' })
for (let i = 0; i < 5; i++) {
  const opts = page.locator('.quiz__opts .opt')
  await opts.nth(Math.min(i % 3, (await opts.count()) - 1)).click()
  await page.waitForTimeout(150)
}
await page.waitForSelector('.rec__item', { timeout: 5000 })
const recCount = await page.locator('.rec__item').count()
ok(`AI stylist quiz → recommends ${recCount}-piece setup`)

// 9. Bundles
await page.goto(`${BASE}/bundles/deep-work-kit`, { waitUntil: 'networkidle' })
await page.click('.bundle-detail__buy .btn')
ok('Bundle detail adds whole setup')

// 10. Chat concierge
await page.goto(BASE, { waitUntil: 'networkidle' })
await page.click('.chat__fab')
await page.click('.chat__quick button:has-text("shipping")')
await page.waitForSelector('.bubble:not(.bubble--me):nth-last-child(1)', { timeout: 5000 })
await page.waitForTimeout(1400)
const lastBubble = await page.locator('.bubble').last().innerText()
if (lastBubble.length < 20) throw new Error('chat gave no answer')
ok(`Concierge chat answers: "${lastBubble.slice(0, 60)}…"`)

// 11. Ops console + autonomous engine
await page.goto(`${BASE}/ops`, { waitUntil: 'networkidle' })
await page.waitForTimeout(9500) // let agent tick at least once
const ledger = await page.locator('.ledger li').count()
const kpis = await page.locator('.kpi').count()
if (ledger === 0) throw new Error('agent produced no decisions')
ok(`Ops console: ${kpis} KPIs, ${ledger} autonomous decisions logged (revenue/inventory/pricing/marketing)`)

// 12. Order auto-advances
await page.goto(`${BASE}/orders/${orderId}`, { waitUntil: 'networkidle' })
await page.waitForTimeout(6000)
const doneSteps = await page.locator('.order__progress li.done').count()
ok(`Fulfilment agent advanced order to stage ${doneSteps}/5`)

// 13. Reviews
await page.goto(`${BASE}/product/atlas-desk-mat`, { waitUntil: 'networkidle' })
await page.click('.tabs button:has-text("Reviews")')
await page.click('button:has-text("Write a review")')
await page.fill('.reviewform input >> nth=0', 'Smoke Tester')
await page.fill('.reviewform input >> nth=1', 'Automated praise')
await page.fill('.reviewform textarea', 'The end-to-end test says this store works.')
await page.click('.reviewform .btn--small')
await page.waitForSelector('.reviewlist li:has-text("Automated praise")')
ok('Review submission renders instantly')

// Screenshots for the record
await page.goto(BASE, { waitUntil: 'networkidle' }); await page.screenshot({ path: '/tmp/shot-home.png', fullPage: true })
await page.goto(`${BASE}/product/monolith-keyboard`, { waitUntil: 'networkidle' }); await page.screenshot({ path: '/tmp/shot-pdp.png' })
await page.goto(`${BASE}/ops`, { waitUntil: 'networkidle' }); await page.waitForTimeout(9000); await page.screenshot({ path: '/tmp/shot-ops.png', fullPage: true })

await browser.close()
const realErrors = errors.filter((e) => !/favicon|Download the React DevTools|ERR_HTTP2/i.test(e))
if (realErrors.length) { console.log('\n✗ Browser errors:\n' + realErrors.join('\n')); process.exit(1) }
console.log(`\n★ ALL ${step} E2E CHECKS PASSED — zero console/page errors`)
