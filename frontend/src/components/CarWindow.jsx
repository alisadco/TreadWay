import { useEffect, useState } from 'react'
import Window from './Window'
import { CustomerSearch, Field } from './fields'

const COLORS = [
  ['White', '#fff'], ['Black', '#111'], ['Gray', '#7a7f85'], ['Silver', '#c9cdd2'], ['Blue', '#1d4ed8'],
  ['Red', '#c81e1e'], ['Green', '#15803d'], ['Brown', '#6f4e37'], ['Tan', '#d2b48c'], ['Yellow', '#f5c400'], ['Orange', '#ea580c'],
]

export default function CarWindow({ api, car, owner, odo, onPickOwner, onNewOwner, onSaved, onClose }) {
  const [form, setForm] = useState(() => car ? { ...car }
    : { year: '', make: '', model: '', trim: '', color: '', vin: '', plate: '', plateState: 'MI' })
  const [odoIn, setOdoIn] = useState(odo.odoIn)
  const [odoOut, setOdoOut] = useState(odo.odoOut)
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')
  const field = (label, key, props) => (
    <Field label={label} value={form[key]} set={(v) => setForm({ ...form, [key]: v })} {...props} />
  )

  useEffect(() => {
    if (car) api.history('vehicleId', car.id).then(setHistory).catch((e) => setError(e.message))
  }, [])

  async function save() {
    setError('')
    if (!form.year || !form.make?.trim() || !form.model?.trim()) return setError('Enter a year, make and model.')
    if (!owner) return setError('Choose an owner first.')
    if (odoIn !== '' && odoOut !== '' && Number(odoOut) < Number(odoIn)) {
      return setError('Odometer out can’t be lower than odometer in.')
    }
    try {
      const data = { ...form, year: Number(form.year) }
      let id = car?.id
      if (id) await api.editCar(id, data)
      else id = (await api.addCar(owner.id, data)).id
      await onSaved(await api.getCustomer(owner.id), id, { odoIn, odoOut })
      onClose()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <Window onClose={onClose}>
      <div className="new-ticket">
        <h2>Car</h2>
        {field('Year', 'year', { type: 'number' })}
        <fieldset>
          <legend>Color: {form.color || 'none'}</legend>
          {COLORS.map(([name, hex]) => (
            <button type="button" key={name} className="dot" title={name} aria-label={name}
              aria-pressed={form.color === name} style={{ background: hex }}
              onClick={() => setForm({ ...form, color: name })} />
          ))}
        </fieldset>
        <div className="row">{field('Make', 'make')}{field('Model', 'model')}</div>
        <div className="row">
          {field('VIN', 'vin', { maxLength: 17 })}
          <button type="button" onClick={() => setError('VIN scanning isn’t built yet. Type the VIN for now.')}>Scan</button>
        </div>
        {field('Trim', 'trim')}
        <div className="row">{field('License plate', 'plate', { maxLength: 10 })}{field('Plate state', 'plateState', { maxLength: 2 })}</div>
        <div className="row">
          <Field label="Odometer in" type="number" min="0" value={odoIn} set={setOdoIn} />
          <Field label="Odometer out" type="number" min="0" value={odoOut} set={setOdoOut} />
        </div>

        <fieldset>
          <legend>Owner</legend>
          {owner
            ? <strong>{owner.name}, {owner.phone}</strong>
            : <CustomerSearch api={api} onPick={onPickOwner} onNew={onNewOwner} />}
        </fieldset>
        <fieldset>
          <legend>History</legend>
          {history.length === 0 && <span>No visits yet.</span>}
          {history.map((r) => (
            <p key={r.id}>#{r.id}, {r.date}: {r.service || 'No service'}, ${r.price}
              {r.odoIn != null && `, odo ${r.odoIn}`}</p>
          ))}
        </fieldset>

        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="button" className="save" onClick={save}>Save</button>
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </Window>
  )
}
