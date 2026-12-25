import { useEffect, useState } from 'react'
import AuthForm from './components/AuthForm'
import ShopSetup from './components/ShopSetup'
import ShopBoard from './components/ShopBoard'
import Window from './components/Window'
import ColumnManager from './components/ColumnManager'
import Inventory from './components/Inventory'
import ShopProfile from './components/ShopProfile'
import Services from './components/Services'
import './Home.css'
import { createShop, getMe, joinShop, login, logout, register, selectShop, leaveShop } from './api'
import './theme.css'
import './buttons.css'

export default function App() {
  const [user, setUser] = useState(undefined) // undefined means still checking
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [fontSize, setFontSize] = useState(() => localStorage.getItem('fontSize') || '14px')
  useEffect(() => {
    document.documentElement.style.fontSize = fontSize
    localStorage.setItem('fontSize', fontSize)
  }, [fontSize])
  const [boardVersion, setBoardVersion] = useState(0) // reloads the board after a change
  const [panel, setPanel] = useState(null) // which top button is open
  const [addingShop, setAddingShop] = useState(false)

  useEffect(() => {
    getMe().then(setUser).catch((e) => { setError(e.message); setUser(null) })
  }, [])

  async function run(task) {
    setError('')
    setBusy(true)
    try {
      await task()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const submit = (values) => run(async () => {
    if (mode === 'register') await register(values)
    await login(values)
    setUser(await getMe())
    setMode('login')
  })

  const addShop = (task) => run(async () => {
    await task()
    setUser(await getMe())
    setAddingShop(false)
    setPanel(null)
  })

  if (user === undefined) return <p>Loading…</p>

  if (!user) {
    return (
      <AuthForm
        mode={mode}
        error={error}
        busy={busy}
        onSubmit={submit}
        onSwitchMode={() => { setError(''); setMode(mode === 'login' ? 'register' : 'login') }}
      />
    )
  }

  const shop = user.shops.find((s) => s.id === user.defaultShopId)
  const logOut = () => run(async () => {
    await logout()
    setAddingShop(false)
    setPanel(null)
    setUser(null)
  })

  const leave = () => {
    const message = `Remove ${shop.name} from your account? To rejoin you need this code: ${shop.joinCode}`
    if (window.confirm(message)) addShop(() => leaveShop(shop.id))
  }

  const closePanel = () => { setPanel(null); setAddingShop(false); setError('') }
  const setup = (
    <ShopSetup
      error={error}
      busy={busy}
      onCreate={(values) => addShop(() => createShop(values))}
      onJoin={(code) => addShop(() => joinShop(code))}
    />
  )
  const nav = (
    <nav className="topnav">
      {[['Inventory', '📦'], ['Services', '🔧'], ['Shops', '🏪'], ['Account settings', '👤']].map(([label, icon]) => (
        <button key={label} onClick={() => setPanel(label)}>
          <span aria-hidden="true">{icon}</span>
          {label}
        </button>
      ))}
    </nav>
  )

  return (
    <main>
      {shop ? (
        <ShopBoard key={`${shop.id}-${boardVersion}`} shopId={shop.id} shopName={shop.name} nav={nav} />
      ) : (
        <>
          <header className="topbar"><strong>Welcome, {user.fullName}</strong>
            <button onClick={logOut}>Log out</button></header>
          {setup}
        </>
      )}
      {shop && panel && (
        <Window onClose={closePanel}>
          <div className="panel">
            <h2>{panel}</h2>
            {panel === 'Inventory' && <Inventory key={shop.id} shopId={shop.id} />}
            {panel === 'Services' && <Services key={shop.id} shopId={shop.id} />}
            {panel === 'Shops' && (
              <>
                <select aria-label="Current shop" value={shop.id} disabled={busy}
                  onChange={(e) => addShop(() => selectShop(e.target.value))}>
                  {user.shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <p>Join code: <strong>{shop.joinCode}</strong></p>
                <button onClick={() => setAddingShop(!addingShop)}>Create or join a shop</button>
                {addingShop && setup}
                <ShopProfile key={`profile-${shop.id}`} shopId={shop.id} />
                <ColumnManager key={shop.id} shopId={shop.id} onChanged={() => setBoardVersion((v) => v + 1)} />
                <button className="btn-danger" disabled={busy} onClick={leave}>Leave shop</button>
              </>
            )}
            {panel === 'Account settings' && (
              <>
                <p>{user.fullName}<br />{user.email}</p>
                <label>Font size{' '}
                  <select value={fontSize} onChange={(e) => setFontSize(e.target.value)}>
                    <option value="12px">Small</option>
                    <option value="14px">Medium</option>
                    <option value="16px">Large</option>
                    <option value="18px">Extra large</option>
                  </select>
                </label>
                <button disabled={busy} onClick={logOut}>Log out</button>
              </>
            )}
            {error && !addingShop && <p role="alert">{error}</p>}
            <button className="panel-close" onClick={closePanel}>Close</button>
          </div>
        </Window>
      )}
    </main>
  )
}
