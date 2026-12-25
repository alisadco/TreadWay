import { useState } from 'react'
import LogoInput from './LogoInput'
import './ShopSetup.css'

export default function ShopSetup({ error = '', busy = false, onCreate, onJoin }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [logo, setLogo] = useState('')
  const [code, setCode] = useState('')

  return (
    <div className="shop-setup">
      {error && <p className="shop-error" role="alert">{error}</p>}
      <form onSubmit={(e) => { e.preventDefault(); onCreate({ name, phone, address, logo }) }}>
        <h2>Create a shop</h2>
        <label>
          Shop name
          <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Phone (optional)
          <input type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <label>
          Address (optional)
          <input maxLength={200} value={address} onChange={(e) => setAddress(e.target.value)} />
        </label>
        <LogoInput logo={logo} onChange={setLogo} />
        <button className="btn-primary" disabled={busy}>Create shop</button>
      </form>
      <form onSubmit={(e) => { e.preventDefault(); onJoin(code) }}>
        <h2>Join a shop</h2>
        <label>
          Join code from your shop
          <input required maxLength={8} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        </label>
        <button className="btn-primary" disabled={busy}>Join shop</button>
      </form>
    </div>
  )
}
