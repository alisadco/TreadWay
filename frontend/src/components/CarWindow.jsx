import { useEffect, useState } from 'react'
import Window from './Window'
import { CustomerSearch, Field } from './fields'
import VinScanner from './VinScanner'
import { cleanVin, decodeVin } from './vin'
import useErrors from './useErrors'
import { carErrors, firstError, trimmed } from './validate'

const COLORS = [
  ['White', '#fff'], ['Black', '#111'], ['Gray', '#7a7f85'], ['Silver', '#c9cdd2'], ['Blue', '#1d4ed8'],
  ['Red', '#c81e1e'], ['Green', '#15803d'], ['Brown', '#6f4e37'], ['Tan', '#d2b48c'], ['Yellow', '#f5c400'], ['Orange', '#ea580c'],
]

export default function CarWindow({ api, car, owner, odo, onPickOwner, onNewOwner, onSaved, onClose }) {
  const [form, setForm] = useState(() => car ? { ...car }
    : { year: '', make: '', model: '', trim: '', color: '', vin: '', plate: '', plateState: 'MI' })
  const [odoIn, setOdoIn] = useState(odo.odoIn)
  const [odoOut, setOdoOut] = useState(odo.odoOut)
  const [initial] = useState(() => JSON.stringify([form, odo.odoIn, odo.odoOut]))
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(false)
  const [looking, setLooking] = useState(false)

  async function lookUp(text) {
    setScanning(false)
    const vin = cleanVin(text)
    if (!vin) return setError('A VIN is 17 letters and numbers, without I, O or Q.')
    setError('')
    setForm((current) => ({ ...current, vin }))
    setLooking(true)
    try {
      const found = await decodeVin(vin)
      setForm((current) => ({ ...current, ...found }))
    } catch (e) {
      setError(e.message)
    }
    setLooking(false)
  }
  const errors = carErrors({ ...form, odoIn, odoOut })
  const shown = useErrors(errors)
  const field = (label, key, props) => (
    <Field label={label} value={form[key]} set={(v) => setForm({ ...form, [key]: v })} {...shown.field(key)} {...props} />
  )

  useEffect(() => {
    if (car) api.history('vehicleId', car.id).then(setHistory).catch((e) => setError(e.message))
  }, [])

  async function save() {
    setError('')
    const problem = (message) => (window.confirm(`${message}\nClose without saving?`) ? onClose() : setError(message))
    if (firstError(errors)) {
      shown.showAll()
      return problem(firstError(errors))
    }
    if (!owner) return problem('Choose an owner first.')
    try {
      const data = { ...trimmed(form), year: Number(form.year) }
      let id = car?.id
      if (id) await api.editCar(id, data)
      else id = (await api.addCar(owner.id, data)).id
      await onSaved(await api.getCustomer(owner.id), id, { odoIn, odoOut })
      onClose()
    } catch (e) {
      setError(e.message)
    }
  }

  // closing the window is what saves it
  function finish() {
    if (JSON.stringify([form, odoIn, odoOut]) === initial) return onClose()
    save()
  }

  return (
    <Window onClose={finish}>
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
        <div className="row">{field('Make', 'make', { maxLength: 60 })}{field('Model', 'model', { maxLength: 60 })}</div>
        <div className="row">
          {field('VIN', 'vin', { maxLength: 17 })}
          <button type="button" onClick={() => setScanning(!scanning)}>{scanning ? 'Stop' : 'Scan'}</button>
          <button type="button" disabled={looking || !form.vin} onClick={() => lookUp(form.vin)}>
            {looking ? 'Looking up…' : 'Decode'}
          </button>
        </div>
        {scanning && <VinScanner onScan={lookUp} />}
        {field('Trim', 'trim', { maxLength: 100 })}
        <div className="row">{field('License plate', 'plate', { maxLength: 10 })}{field('Plate state', 'plateState', { maxLength: 2 })}</div>
        <div className="row">
          <Field label="Odometer in" type="number" min="0" value={odoIn} set={setOdoIn} {...shown.field('odoIn')} />
          <Field label="Odometer out" type="number" min="0" value={odoOut} set={setOdoOut} {...shown.field('odoOut')} />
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
        <button type="button" onClick={finish}>Close</button>
      </div>
    </Window>
  )
}
