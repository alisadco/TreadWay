import { useState } from 'react'
import LogoInput from './LogoInput'
import { Field } from './fields'
import useErrors from './useErrors'
import { firstError, joinErrors, shopErrors, trimmed } from './validate'
import './ShopSetup.css'

export default function ShopSetup({ error = '', busy = false, onCreate, onJoin }) {
  const [shop, setShop] = useState({ name: '', phone: '', address: '' })
  const [logo, setLogo] = useState('')
  const [code, setCode] = useState('')
  const badShop = shopErrors(shop)
  const badCode = joinErrors({ code })
  const shownShop = useErrors(badShop)
  const shownCode = useErrors(badCode)

  const field = (label, key, props) => (
    <Field label={label} value={shop[key]} set={(v) => setShop({ ...shop, [key]: v })} {...shownShop.field(key)} {...props} />
  )

  function create(e) {
    e.preventDefault()
    if (firstError(badShop)) return shownShop.showAll()
    onCreate({ ...trimmed(shop), logo })
  }

  function join(e) {
    e.preventDefault()
    if (firstError(badCode)) return shownCode.showAll()
    onJoin(code.trim())
  }

  return (
    <div className="shop-setup">
      {error && <p className="shop-error" role="alert">{error}</p>}
      <form noValidate onSubmit={create}>
        <h2>Create a shop</h2>
        {field('Shop name', 'name', { maxLength: 120 })}
        {field('Phone (optional)', 'phone', { type: 'tel', maxLength: 30 })}
        {field('Address (optional)', 'address', { maxLength: 200 })}
        <LogoInput logo={logo} onChange={setLogo} />
        <button className="btn-primary" disabled={busy}>Create shop</button>
      </form>
      <form noValidate onSubmit={join}>
        <h2>Join a shop</h2>
        <Field label="Join code from your shop" maxLength={8} value={code} set={(v) => setCode(v.toUpperCase())}
          {...shownCode.field('code')} />
        <button className="btn-primary" disabled={busy}>Join shop</button>
      </form>
    </div>
  )
}
