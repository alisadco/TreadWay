import { useEffect, useState } from 'react'
import './NewTicketForm.css'

const CAR_COLORS = [
  ['White', '#ffffff'], ['Black', '#111111'], ['Gray', '#7a7f85'], ['Silver', '#c9cdd2'],
  ['Blue', '#1d4ed8'], ['Red', '#c81e1e'], ['Green', '#15803d'], ['Brown', '#6f4e37'],
  ['Tan', '#d2b48c'], ['Yellow', '#f5c400'], ['Orange', '#ea580c'],
]
const EMPTY_CAR = { year: '', make: '', model: '', trim: '', color: '' }

export default function NewTicketForm({ findCustomers, onSave, onCancel }) {
  const [phone, setPhone] = useState('')
  const [matches, setMatches] = useState([])
  const [customer, setCustomer] = useState(null) // null means a new customer
  const [name, setName] = useState('')
  const [vehicleId, setVehicleId] = useState(null) // null means a new car
  const [car, setCar] = useState(EMPTY_CAR)
  const [plate, setPlate] = useState('')
  const [plateState, setPlateState] = useState('MI')
  const [service, setService] = useState('')
  const [price, setPrice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const digits = phone.replace(/\D/g, '')

  useEffect(() => {
    if (digits.length !== 10) return
    let current = true
    findCustomers(digits)
      .then((found) => {
        if (!current) return
        setMatches(found)
        if (found.length === 1) choose(found[0])
      })
      .catch((e) => current && setError(e.message))
    return () => { current = false }
  }, [digits])

  function chooseCar(next) {
    setVehicleId(next?.id ?? null)
    setPlate(next?.plate ?? '')
    setPlateState(next?.plateState ?? 'MI')
  }

  function choose(next) {
    setCustomer(next)
    chooseCar(next?.cars[0])
  }

  function changePhone(value) {
    setPhone(value)
    setMatches([])
    choose(null)
    setError('')
  }

  async function submit(e) {
    e.preventDefault()
    if (digits.length !== 10) return setError('Enter a 10-digit phone number.')
    setBusy(true)
    setError('')
    try {
      await onSave({
        customerId: customer?.id ?? null,
        customerName: customer ? null : name,
        phone,
        vehicleId,
        car: vehicleId ? null : { ...car, year: Number(car.year) },
        plate,
        plateState,
        service,
        price: Number(price),
      })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const input = (label, value, set, props) => (
    <label>
      {label}
      <input value={value} onChange={(e) => set(e.target.value)} required {...props} />
    </label>
  )
  const carInput = (label, key, props) => input(label, car[key], (v) => setCar({ ...car, [key]: v }), props)
  const pick = (key, selected, onClick, text) => (
    <button key={key} type="button" className="choice" aria-pressed={selected} onClick={onClick}>{text}</button>
  )

  return (
    <form className="new-ticket" onSubmit={submit}>
      <h2>New ticket</h2>
      {input('Phone number', phone, changePhone, { type: 'tel', maxLength: 30, autoFocus: true })}

      {matches.length > 0 && (
        <fieldset>
          <legend>Customer</legend>
          {matches.map((m) => pick(m.id, customer?.id === m.id, () => choose(m), m.name))}
          {pick('new', !customer, () => choose(null), 'New customer')}
        </fieldset>
      )}
      {!customer && input('Customer name', name, setName, { maxLength: 120 })}

      {customer && customer.cars.length > 0 && (
        <fieldset>
          <legend>Car</legend>
          {customer.cars.map((c) => pick(c.id, vehicleId === c.id, () => chooseCar(c),
            [c.color, c.year, c.make, c.model, c.trim].filter(Boolean).join(' ')))}
          {pick('new', !vehicleId, () => chooseCar(null), 'New car')}
        </fieldset>
      )}

      {!vehicleId && (
        <>
          {carInput('Year', 'year', { type: 'number', min: 1900, max: 2100 })}
          {carInput('Make', 'make', { maxLength: 60 })}
          {carInput('Model', 'model', { maxLength: 60 })}
          {carInput('Trim (optional)', 'trim', { maxLength: 100, required: false })}
          <fieldset>
            <legend>Color</legend>
            {CAR_COLORS.map(([label, hex]) => (
              <button key={label} type="button" className="choice" aria-pressed={car.color === label}
                onClick={() => setCar({ ...car, color: car.color === label ? '' : label })}>
                <span className="swatch" style={{ background: hex }} />
                {label}
              </button>
            ))}
          </fieldset>
        </>
      )}

      {input('License plate (optional)', plate, (v) => setPlate(v.toUpperCase()), { maxLength: 10, required: false })}
      {input('Plate state', plateState, (v) => setPlateState(v.toUpperCase()), { maxLength: 2, pattern: '[A-Z]{2}', required: plate !== '' })}
      {input('Service', service, setService, { maxLength: 1000 })}
      {input('Price ($)', price, setPrice, { type: 'number', min: 0, step: '0.01' })}

      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Add ticket'}</button>
      <button type="button" onClick={onCancel}>Cancel</button>
    </form>
  )
}
