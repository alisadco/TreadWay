import { useState } from 'react'
import './ShopSetup.css'

export default function ShopSetup({ error = '', busy = false, onCreate, onJoin }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')

  return (
    <div className="shop-setup">
      {error && <p className="shop-error" role="alert">{error}</p>}
      <form onSubmit={(e) => { e.preventDefault(); onCreate({ name, phone }) }}>
        <h2>Create a shop</h2>
        <label>
          Shop name
          <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Phone (optional)
          <input type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <button disabled={busy}>Create shop</button>
      </form>
      <form onSubmit={(e) => { e.preventDefault(); onJoin(code) }}>
        <h2>Join a shop</h2>
        <label>
          Join code from your shop
          <input required maxLength={8} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        </label>
        <button disabled={busy}>Join shop</button>
      </form>
    </div>
  )
}
