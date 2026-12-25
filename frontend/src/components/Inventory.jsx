import { useEffect, useRef, useState } from 'react'
import { ticketApi } from '../api'
import printReorder, { toReorder } from './printReorder'
import { firstError, stockErrors, trimmed } from './validate'
import './Shop.css'

const FIELDS = [['name', 'Item name'], ['cost', 'Cost'], ['price', 'Sell price'], ['quantity', 'Stock'], ['minQty', 'Min'], ['maxQty', 'Max']]
const EMPTY = { name: '', cost: '', price: '', quantity: '', minQty: '', maxQty: '' }

export default function Inventory({ shopId }) {
  const [rows, setRows] = useState([])
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(null) // the item being added or edited
  const [error, setError] = useState('')
  const [tried, setTried] = useState(false) // marks bad boxes after a save was attempted
  const errors = form ? stockErrors(form) : {}
  const api = ticketApi(shopId)
  const skip = useRef(false) // true while saving or cancelling
  const load = () => api.inventory().then(setRows)
  const run = (task, done) => task.then(load).then(() => { done?.(); setError('') }).catch((e) => setError(e.message))

  useEffect(() => { load().catch((e) => setError(e.message)) }, [shopId])

  function open(item) {
    skip.current = false
    setTried(false)
    setError('')
    setForm(item)
  }

  // the row saves itself when you press Enter or click anywhere outside it
  async function commit() {
    if (skip.current) return
    if (firstError(errors)) {
      setTried(true)
      return setError(firstError(errors))
    }
    skip.current = true
    try {
      await api.saveItem(trimmed(form))
      await load()
      setForm((current) => (current === form ? null : current))
      setError('')
    } catch (e) {
      setError(e.message)
    }
    skip.current = false
  }

  async function report() {
    try {
      const [profile, items] = await Promise.all([api.profile(), api.inventory()])
      const low = toReorder(items)
      if (!low.length) return setError('Nothing is below its minimum right now.')
      setError('')
      printReorder(profile, low)
    } catch (e) {
      setError(e.message)
    }
  }

  const editor = () => (
    <form key="form" className="stock-row" noValidate onSubmit={(e) => e.preventDefault()}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) commit() }}
      onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') commit() }}>
      {FIELDS.map(([key, label]) => (
        <input key={key} aria-label={label} aria-invalid={tried && errors[key] ? true : undefined} placeholder={label} value={form[key]}
          {...(key === 'name' ? { maxLength: 200, autoFocus: true }
            : { type: 'number', step: 'any', min: key === 'quantity' ? undefined : 0 })}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
      ))}
      <button type="button" onMouseDown={(e) => e.preventDefault()}
        onClick={() => { skip.current = true; setForm(null); setError('') }}>Cancel</button>
    </form>
  )

  const shown = rows.filter((r) => r.name.toLowerCase().includes(query.toLowerCase().trim()))

  return (
    <div className="inventory">
      <div className="bar">
        <input type="search" aria-label="Search inventory" placeholder="Search" maxLength={100} value={query}
          onChange={(e) => setQuery(e.target.value)} />
        <button className="btn-primary" type="button" onClick={() => open({ ...EMPTY })}>New item</button>
        <button type="button" onClick={report}>Print reorder report</button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="service-card stock-list">
        <div className="stock-row">{FIELDS.map(([key, label]) => <strong key={key}>{label}</strong>)}</div>
        {form && !form.id && editor()}
        {shown.map((r) => (form?.id === r.id ? editor() : (
          <div key={r.id} className="stock-row">
            <span>{r.name}</span>
            <span>${Number(r.cost).toFixed(2)}</span>
            <span>${Number(r.price).toFixed(2)}</span>
            <span className={Number(r.quantity) < Number(r.minQty) ? 'low' : ''}>{r.quantity}</span>
            <span>{r.minQty}</span>
            <span>{r.maxQty}</span>
            <button type="button" onClick={() => open(r)}>Edit</button>
            <button className="btn-danger" type="button" onClick={() => window.confirm(`Delete ${r.name}?`) && run(api.deleteItem(r.id))}>Delete</button>
          </div>
        )))}
        {shown.length === 0 && <p>{rows.length ? 'No items match.' : 'No items yet.'}</p>}
      </div>
    </div>
  )
}
