import { useEffect, useState } from 'react'

export const describe = (c) =>
  [c.color, c.year, c.make, c.model, c.trim, c.plate && `(${c.plate})`].filter(Boolean).join(' ')

export function Field({ label, value, set, error, ...props }) {
  return (
    <label>{label}
      <input value={value ?? ''} onChange={(e) => set(e.target.value)} aria-invalid={error ? true : undefined} {...props} />
      <FieldError>{error}</FieldError>
    </label>
  )
}

export function FieldError({ children }) {
  return children ? <small className="field-error" role="alert">{children}</small> : null
}

// a search field with a dropdown of matches and a "new" option at the bottom
export function SearchField({ label, placeholder, search, preset = [], newLabel, onNew }) {
  const [text, setText] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setResults([])
    if (text.trim().length < 2) return
    let current = true
    const timer = setTimeout(() => {
      search(text).then((list) => current && setResults(list)).catch(() => {})
    }, 250)
    return () => { current = false; clearTimeout(timer) }
  }, [text])

  const options = text.trim().length < 2 ? preset : results
  return (
    <div className="dropdown" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Field label={label} placeholder={placeholder} autoComplete="off" maxLength={100} value={text}
        set={(v) => { setText(v); setOpen(true) }} onFocus={() => setOpen(true)} />
      {open && (
        <div className="dropdown menu" onMouseDown={(e) => e.preventDefault()}>
          {options.map((o) => (
            <button type="button" key={o.key} onClick={() => { setOpen(false); setText(''); o.pick() }}>{o.label}</button>
          ))}
          {text.trim().length >= 2 && options.length === 0 && <span>No matches yet.</span>}
          <button type="button" onClick={() => { setOpen(false); onNew(text.trim()) }}>{newLabel}</button>
        </div>
      )}
    </div>
  )
}

// puts what was typed into the right box of the new customer form
function prefill(text) {
  if (text.includes('@')) return { email: text }
  if (/^[0-9()+ .-]+$/.test(text)) return { phone: text }
  const [firstName = '', ...rest] = text.split(' ')
  return { firstName, lastName: rest.join(' ') }
}

export function CustomerSearch({ api, onPick, onNew }) {
  return (
    <SearchField label="Customer" placeholder="Phone, email or name" newLabel="+ New customer"
      search={async (q) => (await api.findCustomers(q)).map((c) => ({
        key: c.id, label: [c.name, c.phone, c.email].filter(Boolean).join(', '), pick: () => onPick(c),
      }))}
      onNew={(text) => onNew(prefill(text))} />
  )
}
