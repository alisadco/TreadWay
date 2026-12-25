import { useEffect, useState } from 'react'
import { ticketApi } from '../api'
import LogoInput from './LogoInput'
import useAutosave from './useAutosave'
import { Field } from './fields'
import { firstError, profileErrors, trimmed } from './validate'

export default function ShopProfile({ shopId }) {
  const [form, setForm] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    ticketApi(shopId).profile().then(setForm).catch((e) => setMessage(e.message))
  }, [shopId])

  const change = (changes) => { setForm({ ...form, ...changes }); setMessage('') }
  const errors = form ? profileErrors(form) : {}
  useAutosave(form && JSON.stringify(form),
    async () => {
      if (firstError(errors)) throw new Error('Not saved yet. Fix the marked fields.')
      await ticketApi(shopId).saveProfile(trimmed(form))
      setMessage('Saved.')
    }, (e) => setMessage(e.message))

  if (!form) return message && <p role="alert">{message}</p>

  const field = (label, key, props) => (
    <Field label={label} value={form[key]} set={(v) => change({ [key]: v })} error={errors[key]} {...props} />
  )

  return (
    <section className="box">
      <h3>Receipt and tax</h3>
      {field('Address ', 'address', { maxLength: 200 })}
      {field('Phone ', 'phone', { type: 'tel', maxLength: 30 })}
      {field('Sales tax (%) ', 'taxRate', { type: 'number', min: 0, max: 30, step: 0.001 })}
      <label className="check"><input type="checkbox" checked={form.taxLabor} onChange={(e) => change({ taxLabor: e.target.checked })} /> Also tax labor</label>
      <LogoInput logo={form.logo} onChange={(logo) => change({ logo })} />
      {message && <span role="status">{message}</span>}
    </section>
  )
}
