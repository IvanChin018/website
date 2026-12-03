import { useEffect, useRef, useState } from 'react'
import { chatReply } from '../ai/stylist.js'

// ─── "Mono" concierge chatbot ────────────────────────────────────────────────
export default function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState([
    { me: false, text: "Hi — I'm Mono, the store concierge. Ask me anything about shipping, materials, or what to buy." },
  ])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const endRef = useRef(null)
  const quick = ['How fast is shipping?', "What's your return policy?", 'Recommend a setup', 'Any discount codes?']

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, typing, open])

  const send = (text) => {
    if (!text.trim()) return
    setMsgs((m) => [...m, { me: true, text }])
    setInput('')
    setTyping(true)
    setTimeout(() => {
      const reply = chatReply(text)
      setMsgs((m) => [...m, { me: false, text: reply }])
      setTyping(false)
    }, 600 + Math.random() * 500)
  }

  return (
    <div className={`chat ${open ? 'chat--open' : ''}`}>
      {open && (
        <div className="chat__panel" role="dialog" aria-label="Concierge chat">
          <div className="chat__head">
            <span className="chat__avatar">M</span>
            <div><b>Mono · Concierge</b><small>online — answers instantly</small></div>
            <button onClick={() => setOpen(false)} aria-label="Close chat">✕</button>
          </div>
          <div className="chat__body">
            {msgs.map((m, i) => (
              <div key={i} className={`bubble ${m.me ? 'bubble--me' : ''}`}>{m.text}</div>
            ))}
            {typing && <div className="bubble typing"><i /><i /><i /></div>}
            <div ref={endRef} />
          </div>
          <div className="chat__quick">
            {quick.map((q) => <button key={q} onClick={() => send(q)}>{q}</button>)}
          </div>
          <form className="chat__input" onSubmit={(e) => { e.preventDefault(); send(input) }}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about products, shipping, returns…" aria-label="Message" />
            <button type="submit" aria-label="Send">↑</button>
          </form>
        </div>
      )}
      <button className="chat__fab" onClick={() => setOpen((o) => !o)} aria-label="Open concierge chat">
        {open ? '✕' : '💬'}
      </button>
    </div>
  )
}
