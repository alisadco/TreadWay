import { useEffect, useRef, useState } from 'react'
import { WindowHead } from './Window'

const PREMADE = [
  ['Car is ready', 'your {car} is ready for pick up.'],
  ['Being worked on', 'your {car} is being worked on now.'],
  ['Waiting for parts', 'we are waiting for parts for your {car}. We will text you when they arrive.'],
  ['Estimate ready', 'your estimate for the {car} is {total}. Reply YES to approve or call us with questions.'],
  ['Running late', 'your {car} is taking longer than expected. Sorry for the wait.'],
  ['Appointment reminder', 'this is a reminder about your upcoming visit for your {car}.'],
]

export default function Messages({ api, customer, car, total, shopName, onEmail, onClose }) {
  const [data, setData] = useState(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  const load = () => api.messages(customer.id).then(setData).catch((e) => setError(e.message))

  useEffect(() => {
    load()
    const timer = setInterval(load, 10000) // looks for replies
    return () => clearInterval(timer)
  }, [customer.id])

  // the braces matter: newer browsers return a promise here, which React would take for a cleanup function
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [data?.messages.length])

  function premade(i) {
    const first = customer.firstName || customer.name.split(' ')[0]
    const body = PREMADE[i][1].replace('{car}', car).replace('{total}', `$${total.toFixed(2)}`)
    // the first text to a customer says how to opt out
    const stop = data.messages.some((m) => !m.inbound) ? '' : ' Reply STOP to opt out.'
    setText(`Hi ${first}, ${body} - ${shopName}${stop}`)
  }

  async function send(e) {
    e.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    try {
      const result = await api.sendMessage(customer.id, text)
      setError(result.error)
      if (!result.error) setText('')
      await load()
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  return (
    <div className="chat">
      <WindowHead onClose={onClose}>
        <h2>{customer.name} <small>{customer.phone}</small></h2>
        <button type="button" onClick={onEmail}>Email instead</button>
      </WindowHead>
      <div className="window-body">
      {data && (
        <label className="check">
          <input type="checkbox" checked={data.consent}
            onChange={(e) => api.setConsent(customer.id, e.target.checked).then(load).catch((err) => setError(err.message))} />
          {' '}Customer agreed to receive text messages
        </label>
      )}
      <div className="chat-log" aria-live="polite">
        {data?.messages.length === 0 && <p>No messages yet.</p>}
        {data?.messages.map((m) => (
          <p key={m.id} className={m.inbound ? 'in' : 'out'}>
            {m.body}<small>{new Date(m.date).toLocaleString()}</small>
          </p>
        ))}
        <span ref={end} />
      </div>
      {data && !data.configured && <p role="alert">Twilio is not set up on the server, so texts can’t be sent yet.</p>}
      {(error || data?.warning) && <p role="alert">{error || data.warning}</p>}
      <form onSubmit={send}>
        <select aria-label="Pre-made messages" value="" disabled={!data} onChange={(e) => premade(e.target.value)}>
          <option value="" disabled>Pre-made messages</option>
          {PREMADE.map(([label], i) => <option key={label} value={i}>{label}</option>)}
        </select>
        <textarea aria-label="Message" placeholder="Type a message" rows={3} maxLength={1600} value={text}
          onChange={(e) => setText(e.target.value)} />
        <button className="btn-primary" type="submit" disabled={busy || !data?.configured || !data.consent || !text.trim()}>Send message</button>
      </form>
      </div>
    </div>
  )
}
