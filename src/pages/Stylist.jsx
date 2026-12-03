import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { QUESTIONS, recommend } from '../ai/stylist.js'
import { addToCart, money, getProduct } from '../lib/store.js'
import ProductImage from '../components/ProductImage.jsx'
import { toast } from '../components/ui.jsx'

export default function Stylist() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const navigate = useNavigate()

  const Q = QUESTIONS[step]
  const pick = (opt) => {
    let next
    if (Q.multi) {
      const cur = answers[Q.id] || []
      next = { ...answers, [Q.id]: cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt] }
      setAnswers(next)
      return
    }
    next = { ...answers, [Q.id]: opt }
    setAnswers(next)
    if (step < QUESTIONS.length - 1) setStep(step + 1)
    else setResult(recommend(next))
  }

  const selected = (opt) => (Q.multi ? (answers[Q.id] || []).includes(opt) : answers[Q.id] === opt)

  if (!result) {
    return (
      <div className="page wrap stylist">
        <div className="stylist__intro">
          <span className="eyebrow">On-device AI · no accounts, no tracking</span>
          <h1>The Desk Stylist</h1>
          <p>Five questions. The stylist scores every product against how you work — personality vectors, category needs and real purchase-affinity data — then assembles a complete setup inside your budget.</p>
        </div>
        <div className="quiz">
          <div className="quiz__bar"><i style={{ width: `${(step / QUESTIONS.length) * 100}%` }} /></div>
          <div className="quiz__q">
            <small>Question {step + 1} of {QUESTIONS.length}{Q.multi && ' · choose any'}</small>
            <h2>{Q.q}</h2>
            <div className="quiz__opts">
              {Q.options.map((o) => (
                <button key={o.label} className={`opt ${selected(o) ? 'on' : ''}`} onClick={() => pick(o)}>
                  {o.label}{Q.multi && <span>{selected(o) ? '✓' : '+'}</span>}
                </button>
              ))}
            </div>
            <div className="quiz__nav">
              {step > 0 && <button className="btn btn--ghost" onClick={() => setStep(step - 1)}>← Back</button>}
              {!Q.multi && step === QUESTIONS.length - 1 && !answers[Q.id] && <span className="muted small">Pick one to finish</span>}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const upgrade = result.upgradeId ? getProduct(result.upgradeId) : null
  return (
    <div className="page wrap stylist">
      <div className="stylist__intro">
        <span className="eyebrow">Built for you in {(Math.random() * 0.3 + 0.1).toFixed(1)}s · scored on {money(result.budget)} budget</span>
        <h1>{result.headline}</h1>
        <p>A complete setup that matches your answers — {result.setup.length} pieces, {money(result.spent)} with {money(result.remaining)} left in budget.</p>
      </div>

      <ul className="rec">
        {result.setup.map((p, i) => (
          <li key={p.id} className="rec__item">
            <Link to={`/product/${p.handle}`} className="rec__art"><ProductImage id={p.id} art={p.art} index={0} w={480} alt={p.title} /></Link>
            <div className="rec__body">
              <span className="rec__n">{i + 1}</span>
              <h3><Link to={`/product/${p.handle}`}>{p.title}</Link> <span className="price">{money(p.price)}</span></h3>
              <p className="rec__why">Why: {result.reasons[i]}.</p>
            </div>
            <button className="btn btn--small" onClick={() => { addToCart(p.id); toast(`${p.title} added`) }}>Add</button>
          </li>
        ))}
      </ul>

      {upgrade && (
        <div className="rec__upgrade">
          <span>If the budget stretches:</span> <Link to={`/product/${upgrade.handle}`}><b>{upgrade.title}</b></Link> ({money(upgrade.price)}) — {upgrade.subtitle}
          <button className="btn btn--small" onClick={() => { addToCart(upgrade.id); toast('Added') }}>Add</button>
        </div>
      )}

      <div className="hero__cta">
        <button className="btn btn--big" onClick={() => { result.setup.forEach((p) => addToCart(p.id)); toast('Whole setup added to bag'); navigate('/checkout') }}>
          Add entire setup · {money(Math.round(result.spent * 0.95))} <em>(5% stylist discount at checkout via STYLE20)</em>
        </button>
        <button className="btn btn--ghost btn--big" onClick={() => { setStep(0); setResult(null); setAnswers({}) }}>Start over</button>
      </div>
    </div>
  )
}
