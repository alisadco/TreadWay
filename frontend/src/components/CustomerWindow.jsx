import { useState } from 'react'
import Window from './Window'
import { Field, describe } from './fields'
import useErrors from './useErrors'
import { customerErrors, firstError, trimmed } from './validate'

export default function CustomerWindow({ api, customer, prefill, onSaved, onAddCar, onEditCar, onClose }) {
  const [form, setForm] = useState(() => customer
    ? { ...customer, firstName: customer.firstName ?? customer.name }
    : { firstName: '', lastName: '', phone: '', email: '', address: '', city: '', state: 'MI', zip: '', ...prefill })
  const [initial] = useState(() => JSON.stringify(form))
  const [history, setHistory] = useState(null)
  const [error, setError] = useState('')
  const errors = customerErrors(form)
  const shown = useErrors(errors)
  const field = (label, key, props) => (
    <Field label={label} value={form[key]} set={(v) => setForm({ ...form, [key]: v })} {...shown.field(key)} {...props} />
  )

  async function attempt(task) {
    setError('')
    try { await task() } catch (e) { setError(e.message) }
  }

  // saving first means a new customer exists before a car is added
  const save = async () => {
    if (firstError(errors)) {
      shown.showAll()
      throw new Error(firstError(errors))
    }
    if (!customer) return api.addCustomer(trimmed(form))
    await api.editCustomer(customer.id, trimmed(form))
    return api.getCustomer(customer.id)
  }

  // closing the window is what saves it
  async function finish() {
    if (JSON.stringify(form) === initial) return onClose()
    try {
      onSaved(await save())
      onClose()
    } catch (e) {
      if (window.confirm(`${e.message}\nClose without saving?`)) onClose()
      else setError(e.message)
    }
  }

  return (
    <Window onClose={finish}>
      <div className="new-ticket">
        <h2>Customer</h2>
        <div className="row">{field('First', 'firstName', { maxLength: 59 })}{field('Last', 'lastName', { maxLength: 60 })}</div>
        {field('Phone number', 'phone', { type: 'tel', maxLength: 30 })}
        {field('Email', 'email', { type: 'email', maxLength: 255 })}
        <div className="row">{field('Address', 'address', { maxLength: 200 })}{field('City', 'city', { maxLength: 80 })}</div>
        <div className="row">{field('State', 'state', { maxLength: 2 })}{field('Zip code', 'zip', { maxLength: 10 })}</div>

        <fieldset>
          <legend>Cars</legend>
          {customer?.cars.map((c) => (
            <div key={c.id} className="row">
              <button type="button" onClick={() => attempt(async () => {
                if (JSON.stringify(form) !== initial) onSaved(await save())
                onEditCar(c)
              })}>{describe(c)}</button>
              <button type="button" onClick={() => window.confirm(`Remove ${describe(c)}?`) && attempt(async () => {
                await api.removeCar(customer.id, c.id)
                onSaved(await api.getCustomer(customer.id), c.id)
              })}>Remove</button>
            </div>
          ))}
          <button type="button" onClick={() => attempt(async () => onAddCar(await save()))}>+ Add car</button>
        </fieldset>

        {customer && (
          <button type="button" onClick={() => attempt(async () =>
            setHistory(await api.history('customerId', customer.id)))}>Customer history</button>
        )}
        {history?.map((r) => <p key={r.id}>#{r.id}, {r.date}: {r.service || 'No service'}, ${r.price}</p>)}

        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="button" onClick={finish}>Close</button>
      </div>
    </Window>
  )
}
