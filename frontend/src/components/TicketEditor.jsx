import { useEffect, useState } from 'react'
import CustomerWindow from './CustomerWindow'
import CarWindow from './CarWindow'
import { CustomerSearch, Field, SearchField, describe } from './fields'
import SERVICES from '../services'
import TagEditor, { COLORS } from './TagEditor'
import Payments from './Payments'
import './NewTicketForm.css'

export default function TicketEditor({ ticket, api, columns, columnId, onMove, onSaved, onChanged, onDelete, onClose }) {
  const [customer, setCustomer] = useState(null)
  const [vehicleId, setVehicleId] = useState(ticket.vehicleId)
  const [odo, setOdo] = useState({ odoIn: ticket.odoIn ?? '', odoOut: ticket.odoOut ?? '' })
  const [tags, setTags] = useState(ticket.tags ?? [])
  const [draft, setDraft] = useState({ name: '', color: COLORS[0] }) // tag being typed
  const [column, setColumn] = useState(columnId)
  const [paid, setPaid] = useState(Number(ticket.paid) || 0)
  const [lines, setLines] = useState(null)
  const [customerForm, setCustomerForm] = useState(null)
  const [carForm, setCarForm] = useState(null)
  const [error, setError] = useState('')
  const car = customer?.cars.find((c) => c.id === vehicleId)
  const fail = (e) => setError(e.message)

  useEffect(() => {
    Promise.all([
      ticket.customerId ? api.getCustomer(ticket.customerId) : null,
      api.ticketServices(ticket.id),
    ]).then(([c, l]) => { setCustomer(c); setLines(l) }).catch(fail)
  }, [])

  // writes the ticket with any changes that haven't reached state yet
  async function persist(changes = {}) {
    const next = { customer, vehicleId, odo, lines, tags, ...changes }
    const num = (v) => (v === '' ? null : Number(v))
    await api.saveTicket(ticket.id, {
      customerId: next.customer?.id ?? null,
      vehicleId: next.vehicleId,
      odoIn: num(next.odo.odoIn),
      odoOut: num(next.odo.odoOut),
      tags: next.tags,
      services: next.lines.filter((l) => l.name.trim()).map((l) => ({ name: l.name, price: Number(l.price) || 0 })),
    })
    await onChanged()
  }

  // fill in a car automatically only when the customer has exactly one
  const onlyCar = (c) => (c.cars.length === 1 ? c.cars[0].id : null)

  function attach(nextCustomer, carId = onlyCar(nextCustomer)) {
    setCustomer(nextCustomer)
    setVehicleId(carId)
    persist({ customer: nextCustomer, vehicleId: carId }).catch(fail)
  }

  const setLine = (i, key, value) => setLines(lines.map((l, n) => (n === i ? { ...l, [key]: value } : l)))

  const addOwner = (match) => api.addOwner(customer.id, match.id)
    .then(() => api.getCustomer(customer.id)).then((c) => attach(c, match.id)).catch(fail)

  // one dropdown row per owner, so picking a car also fills in the customer
  const findVehicles = async (q) => (await api.findCars(q)).flatMap(({ car: match, owners }) => {
    const rows = owners.map((o) => ({
      key: `${match.id}-${o.id}`, label: `${describe(match)}: ${o.name}`, pick: () => attach(o, match.id),
    }))
    if (customer && !owners.some((o) => o.id === customer.id)) {
      rows.push({ key: `${match.id}-add`, label: `Add ${customer.name} as owner of ${describe(match)}`,
        pick: () => addOwner(match) })
    }
    return rows
  })

  const total = (lines ?? []).filter((l) => l.name.trim()).reduce((sum, l) => sum + (Number(l.price) || 0), 0)

  async function saveAll() {
    if (column === 'invoice' && columnId !== 'invoice' && !(total > 0 && paid >= total - 0.001)) {
      return setError('This ticket isn’t fully paid, so it can’t go to Invoice.')
    }
    const pending = draft.name.trim() ? [{ name: draft.name.trim(), color: draft.color }] : []
    try {
      await persist({ tags: [...tags, ...pending].slice(0, 10) })
      if (column !== columnId) onMove(column)
      await onSaved()
    } catch (e) {
      fail(e)
    }
  }

  if (!lines) return <div className="new-ticket">{error || 'Loading…'}</div>

  return (
    <div className="new-ticket">
      <h2>Ticket #{ticket.id}</h2>
      <div className="pair">
        <div>
      {customer ? (
        <div className="row">
          <Field label="Customer" readOnly value={`${customer.name}, ${customer.phone}`} set={() => {}} />
          <button type="button" onClick={() => setCustomerForm({ customer })}>Edit</button>
          <button type="button" onClick={() => {
            setCustomer(null)
            setVehicleId(null)
            persist({ customer: null, vehicleId: null }).catch(fail)
          }}>Clear</button>
        </div>
      ) : (
        <CustomerSearch api={api} onPick={(c) => attach(c)} onNew={(prefill) => setCustomerForm({ prefill })} />
      )}

        </div>
        <div>
      {car ? (
        <div className="row">
          <Field label="Vehicle" readOnly value={describe(car)} set={() => {}} />
          <button type="button" onClick={() => setCarForm({ car })}>Edit</button>
          <button type="button" onClick={() => {
            setVehicleId(null)
            persist({ vehicleId: null }).catch(fail)
          }}>Clear</button>
        </div>
      ) : (
        <SearchField key={customer?.id ?? 'none'} label="Vehicle" placeholder="Plate, VIN, year, make or model"
          newLabel="+ New vehicle" search={findVehicles} onNew={() => setCarForm({})}
          preset={(customer?.cars ?? []).map((c) => ({
            key: c.id, label: describe(c), pick: () => attach(customer, c.id),
          }))} />
      )}
        </div>
      </div>

      <TagEditor tags={tags} onChange={setTags} draft={draft} onDraft={setDraft} />

      <fieldset>
        <legend>Services</legend>
        {lines.map((line, i) => (
          <div key={i} className="row">
            <Field label="Service" readOnly value={line.name} set={() => {}} />
            <Field label="Price ($)" type="number" min="0" step="0.01" value={line.price} set={(v) => setLine(i, 'price', v)} />
            <button type="button" onClick={() => setLines(lines.filter((_, n) => n !== i))}>Remove</button>
          </div>
        ))}
        <select aria-label="Add a service" value="" onChange={(e) => {
          const service = SERVICES.find((s) => s.name === e.target.value)
          setLines([...lines, { ...service }])
        }}>
          <option value="" disabled>+ Add a service</option>
          {SERVICES.map((s) => <option key={s.name} value={s.name}>{s.name} (${s.price})</option>)}
        </select>
        <strong>Total: ${lines.reduce((sum, l) => sum + (Number(l.price) || 0), 0).toFixed(2)}</strong>
      </fieldset>

      <Payments api={api} ticketId={ticket.id} total={total} beforePay={persist}
        onChange={(sum) => { setPaid(sum); onChanged() }} />

      <label>Column
        <select value={column} onChange={(e) => setColumn(e.target.value)}>
          {columns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>

      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="button" className="save" onClick={saveAll}>Save</button>
      <button type="button" onClick={() => window.confirm('Delete this ticket?') && onDelete().catch(fail)}>Delete ticket</button>
      <button type="button" onClick={onClose}>Close</button>

      {carForm && (
        <CarWindow api={api} car={carForm.car} owner={customer} odo={odo}
          onPickOwner={setCustomer} onNewOwner={(prefill) => setCustomerForm({ prefill })}
          onSaved={async (c, id, nextOdo) => {
            setCustomer(c)
            setVehicleId(id)
            setOdo(nextOdo)
                    await persist({ customer: c, vehicleId: id, odo: nextOdo })
          }}
          onClose={() => setCarForm(null)} />
      )}
      {customerForm && (
        <CustomerWindow api={api} {...customerForm}
          onSaved={(c, removedId) => {
            const keep = vehicleId !== removedId && c.cars.some((x) => x.id === vehicleId)
            attach(c, keep ? vehicleId : onlyCar(c))
            setCustomerForm(customerForm.customer ? { customer: c } : null)
          }}
          onAddCar={(c) => { attach(c, vehicleId); setCustomerForm(null); setCarForm({}) }}
          onEditCar={(c) => { setCustomerForm(null); setCarForm({ car: c }) }}
          onClose={() => setCustomerForm(null)} />
      )}
    </div>
  )
}
