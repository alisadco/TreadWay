import { useEffect, useRef, useState } from 'react'
import { ticketApi } from '../api'
import Items, { sum } from './Items'
import { cleanItems } from './lineMath'
import { MAX_CATALOG, firstError, serviceErrors } from './validate'
import './Shop.css'

export default function Services({ shopId }) {
  const [rows, setRows] = useState(null)
  const [stock, setStock] = useState([])
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const api = ticketApi(shopId)
  const latest = useRef(null)
  const saving = useRef(Promise.resolve())

  useEffect(() => {
    Promise.all([api.services(), api.inventory()]).then(([services, parts]) => {
      setStock(parts)
      setRows(services.map((s, key) => ({ key, name: s.name, items: JSON.parse(s.items), open: false })))
    }).catch((e) => setMessage(e.message))
  }, [shopId])

  // every change saves itself; saves run one at a time and only the newest list is sent
  function change(next) {
    setRows(next)
    latest.current = next
    saving.current = saving.current.then(async () => {
      if (latest.current !== next) return
      const named = next.filter((r) => r.name.trim())
      const problem = named.map((r) => firstError(serviceErrors(r))).find(Boolean)
      if (problem) throw new Error(`Not saved yet. ${problem}`)
      await api.saveServices(named.map((r) => ({ name: r.name, items: JSON.stringify(cleanItems(r.items)) })))
      setMessage(named.length < next.length ? 'A service without a name is not saved yet.' : 'Saved.')
    }).catch((e) => setMessage(e.message))
  }
  const edit = (key, changes) => change(rows.map((r) => (r.key === key ? { ...r, ...changes } : r)))
  const toggle = (key) => setRows(rows.map((r) => (r.key === key ? { ...r, open: !r.open } : r)))

  if (!rows) return <p>{message || 'Loading…'}</p>

  return (
    <div className="services">
      <div className="bar">
        <input type="search" aria-label="Search service" placeholder="Search service" maxLength={100} value={query}
          onChange={(e) => setQuery(e.target.value)} />
        <button className="btn-primary" type="button" disabled={rows.length >= MAX_CATALOG} onClick={() => {
          setQuery('')
          change([{ key: Date.now(), name: '', items: [], open: true }, ...rows])
        }}>New service</button>
      </div>
      <div className="service-card list">
        {rows.filter((r) => r.name.toLowerCase().includes(query.toLowerCase())).map((r) => (
          <div key={r.key} className="service-card">
            <div className="bar">
              <input aria-label="Service name" placeholder="Service name" maxLength={200} value={r.name}
                onChange={(e) => edit(r.key, { name: e.target.value })} />
              <span>${sum(r.items).toFixed(2)}</span>
              <button className="btn-icon" type="button" aria-label={r.open ? 'Collapse' : 'Expand'} aria-expanded={r.open}
                onClick={() => toggle(r.key)}>{r.open ? '−' : '+'}</button>
            </div>
            {r.open && (
              <>
                <Items items={r.items} stock={stock} onChange={(items) => edit(r.key, { items })} />
                <button type="button" disabled={rows.length >= MAX_CATALOG} onClick={() => {
                  // the copy goes right below, opened, ready to rename
                  const copy = { key: Date.now(), open: true, name: `${r.name.slice(0, 193)} (copy)`,
                    items: r.items.map((item) => ({ ...item })) }
                  change(rows.flatMap((x) => (x.key === r.key ? [{ ...x, open: false }, copy] : [x])))
                }}>Duplicate service</button>
                <button className="btn-danger" type="button" onClick={() => change(rows.filter((x) => x.key !== r.key))}>Delete service</button>
              </>
            )}
          </div>
        ))}
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  )
}
