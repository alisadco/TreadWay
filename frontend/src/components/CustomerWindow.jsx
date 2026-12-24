import { useState } from 'react'
import Window from './Window'
import { Field, describe } from './fields'

export default function CustomerWindow({ api, customer, prefill, onSaved, onAddCar, onEditCar, onClose }) {
  const [form, setForm] = useState(() => customer
    ? { ...customer, firstName: customer.firstName ?? customer.name }
    : { firstName: '', lastName: '', phone: '', email: '', address: '', city: '', state: 'MI', zip: '', ...prefill })
  const [history, setHistory] = useState(null)
  const [error, setError] = useState('')
  const field = (label, key, props) => (
    <Field label={label} value={form[key]} set={(v) => setForm({ ...form, [key]: v })} {...props} />
  )

  async function attempt(task) {
    setError('')
    try { await task() } catch (e) { setError(e.message) }
  }

  // saving first means a new customer exists before a car is added
  const save = async () => {
    if (!form.firstName.trim() || !form.phone?.trim()) throw new Error('Enter a first name and phone number.')
    if (!customer) return api.addCustomer(form)
    await api.editCustomer(customer.id, form)
    return api.getCustomer(customer.id)
  }

  return (
    <Window onClose={onClose}>
      <div className="new-ticket">
        <h2>Customer</h2>
        <div className="row">{field('First', 'firstName')}{field('Last', 'lastName')}</div>
        {field('Phone number', 'phone', { type: 'tel' })}
        {field('Email', 'email', { type: 'email' })}
        <div className="row">{field('Address', 'address')}{field('City', 'city')}</div>
        <div className="row">{field('State', 'state', { maxLength: 2 })}{field('Zip code', 'zip', { maxLength: 10 })}</div>

        <fieldset>
          <legend>Cars</legend>
          {customer?.cars.map((c) => (
            <div key={c.id} className="row">
              <button type="button" onClick={() => onEditCar(c)}>{describe(c)}</button>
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
        <button type="button" className="save" onClick={() => attempt(async () => {
          onSaved(await save())
          onClose()
        })}>Save</button>
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </Window>
  )
}
