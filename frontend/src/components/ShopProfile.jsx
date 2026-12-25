import { useEffect, useState } from 'react'
import { ticketApi } from '../api'
import LogoInput from './LogoInput'
import useAutosave from './useAutosave'

export default function ShopProfile({ shopId }) {
  const [form, setForm] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    ticketApi(shopId).profile().then(setForm).catch((e) => setMessage(e.message))
  }, [shopId])

  const change = (changes) => { setForm({ ...form, ...changes }); setMessage('') }
  useAutosave(form && JSON.stringify(form),
    () => ticketApi(shopId).saveProfile(form).then(() => setMessage('Saved.')), (e) => setMessage(e.message))

  if (!form) return message && <p role="alert">{message}</p>

  return (
    <fieldset>
      <legend>Receipt and tax</legend>
      <label>Address <input maxLength={200} value={form.address} onChange={(e) => change({ address: e.target.value })} /></label>
      <label>Phone <input type="tel" maxLength={30} value={form.phone} onChange={(e) => change({ phone: e.target.value })} /></label>
      <label>Sales tax (%) <input type="number" min="0" max="30" step="0.001" value={form.taxRate}
        onChange={(e) => change({ taxRate: e.target.value })} /></label>
      <label><input type="checkbox" checked={form.taxLabor} onChange={(e) => change({ taxLabor: e.target.checked })} /> Also tax labor</label>
      <LogoInput logo={form.logo} onChange={(logo) => change({ logo })} />
      {message && <span role="status">{message}</span>}
    </fieldset>
  )
}
