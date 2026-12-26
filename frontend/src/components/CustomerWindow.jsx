import { useState } from 'react'
import ask from './ask'
import Window, { WindowHead } from './Window'
import { Field } from './fields'
import describe from './describe'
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
      ask(`${e.message}\nClose without saving?`, 'Close without saving', onClose, () => setError(e.message))
    }
  }

  return (
    <Window onClose={finish}>
      <WindowHead onClose={finish}><h2>Customer</h2></WindowHead>
      <div className="window-body stack">
        <section className="box">
          <div className="row">{field('First', 'firstName', { maxLength: 59 })}{field('Last', 'lastName', { maxLength: 60 })}</div>
          <div className="row">
            {field('Phone number', 'phone', { type: 'tel', maxLength: 30 })}
            {field('Email', 'email', { type: 'email', maxLength: 255 })}
          </div>
          {field('Address', 'address', { maxLength: 200 })}
          <div className="row">
            {field('City', 'city', { maxLength: 80 })}
            {field('State', 'state', { maxLength: 2 })}
            {field('Zip code', 'zip', { maxLength: 10 })}
          </div>
        </section>

        <section className="box">
          <div className="bar">
            <h3 className="grow">Vehicles</h3>
            <button className="btn-small" type="button" onClick={() => attempt(async () => onAddCar(await save()))}>+ Add car</button>
          </div>
          {customer?.cars.map((c) => (
            <div key={c.id} className="list-row">
              <button className="link" type="button" onClick={() => attempt(async () => {
                if (JSON.stringify(form) !== initial) onSaved(await save())
                onEditCar(c)
              })}>{describe(c)}</button>
              <button className="btn-small btn-danger" type="button" onClick={() => ask(`Remove ${describe(c)}?`, 'Remove', () => attempt(async () => {
                await api.removeCar(customer.id, c.id)
                onSaved(await api.getCustomer(customer.id), c.id)
              }))}>Remove</button>
            </div>
          ))}
        </section>

        {customer && (
          <section className="box">
            <div className="bar">
              <h3 className="grow">Past visits</h3>
              <button className="btn-small" type="button" onClick={() => attempt(async () =>
                setHistory(await api.history('customerId', customer.id)))}>Customer history</button>
            </div>
            {history?.map((r) => <p className="list-row" key={r.id}>#{r.id}, {r.date}: {r.service || 'No service'}, ${r.price}</p>)}
          </section>
        )}

        {error && <p role="alert">{error}</p>}
        <div className="window-foot"><button className="btn-primary" type="button" onClick={finish}>Done</button></div>
      </div>
    </Window>
  )
}
