import { useEffect, useRef, useState } from 'react'
import ask from './components/ask'
import AuthForm from './components/AuthForm'
import ShopSetup from './components/ShopSetup'
import ShopBoard from './components/ShopBoard'
import Icon from './components/Icon'
import ColumnManager from './components/ColumnManager'
import Inventory from './components/Inventory'
import Reports from './components/Reports'
import ShopProfile from './components/ShopProfile'
import Services from './components/Services'
import { createShop, getMe, joinShop, login, logout, register, selectShop, leaveShop } from './api'

// each page has its own address (#inventory), so reloading and the back button work
const PAGES = ['Workflow', 'Inventory', 'Services', 'Reports', 'Shops', 'Account settings']
const addressOf = (page) => page.toLowerCase().replace(' ', '-')
const currentPage = () => PAGES.find((page) => addressOf(page) === window.location.hash.slice(1)) ?? PAGES[0]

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
  const [page, setPage] = useState(currentPage)
  const [addingShop, setAddingShop] = useState(false)

  useEffect(() => {
    getMe().then(setUser).catch((e) => { setError(e.message); setUser(null) })
  }, [])

  const shown = useRef(page)

  function show(next) {
    shown.current = next
    setPage(next)
    setAddingShop(false)
    setError('')
  }

  useEffect(() => {
    // also fires, a little late, after go(); by then the page is already right
    const follow = () => currentPage() !== shown.current && show(currentPage())
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])

  function go(next) {
    window.location.hash = addressOf(next)
    show(next)
  }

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
    go('Workflow')
  })

  if (user === undefined) return <p className="empty">Loading…</p>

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
    go('Workflow')
    setUser(null)
  })

  const leave = () => {
    const message = `Remove ${shop.name} from your account? To rejoin you need this code: ${shop.joinCode}`
    ask(message, 'Leave shop', () => addShop(() => leaveShop(shop.id)))
  }

  const setup = (
    <ShopSetup
      error={error}
      busy={busy}
      onCreate={(values) => addShop(() => createShop(values))}
      onJoin={(code) => addShop(() => joinShop(code))}
    />
  )

  if (!shop) {
    return (
      <main className="welcome">
        <h2>Welcome, {user.fullName}</h2>
        {setup}
        <button className="link" onClick={logOut}>Log out</button>
      </main>
    )
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><Icon name="tire" size={26} /><span>TreadBay</span></div>
        <nav>
          {PAGES.map((name) => (
            <button key={name} aria-current={page === name ? 'page' : undefined} onClick={() => go(name)}>
              <Icon name={name} />{name}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot"><strong>{shop.name}</strong>{user.fullName}</div>
      </aside>
      <main>
        {page === 'Workflow' ? (
          <ShopBoard key={`${shop.id}-${boardVersion}`} shopId={shop.id} shopName={shop.name} />
        ) : (
          <>
            <header className="topbar"><h2>{page}</h2></header>
            {error && !addingShop && <p role="alert">{error}</p>}
            <div className="page">
              {page === 'Inventory' && <Inventory key={shop.id} shopId={shop.id} />}
              {page === 'Services' && <Services key={shop.id} shopId={shop.id} />}
              {page === 'Reports' && <Reports key={shop.id} shopId={shop.id} />}
              {page === 'Shops' && (
                <div className="stack narrow">
                  <section className="box">
                    <label>Current shop
                      <select value={shop.id} disabled={busy} onChange={(e) => addShop(() => selectShop(e.target.value))}>
                        {user.shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </label>
                    <p className="join-code">Join code for coworkers: <strong>{shop.joinCode}</strong></p>
                    <div className="bar">
                      <button aria-expanded={addingShop} onClick={() => { setError(''); setAddingShop(!addingShop) }}>Create or join a shop</button>
                      <button className="btn-danger" disabled={busy} onClick={leave}>Leave shop</button>
                    </div>
                  </section>
                  {addingShop && setup}
                  <ShopProfile key={`profile-${shop.id}`} shopId={shop.id} />
                  <ColumnManager key={shop.id} shopId={shop.id} onChanged={() => setBoardVersion((v) => v + 1)} />
                </div>
              )}
              {page === 'Account settings' && (
                <section className="box narrow">
                  <div className="summary"><strong>{user.fullName}</strong><span>{user.email}</span></div>
                  <label>Font size
                    <select value={fontSize} onChange={(e) => setFontSize(e.target.value)}>
                      <option value="12px">Small</option>
                      <option value="14px">Medium</option>
                      <option value="16px">Large</option>
                      <option value="18px">Extra large</option>
                    </select>
                  </label>
                  <div className="bar"><button disabled={busy} onClick={logOut}>Log out</button></div>
                </section>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
