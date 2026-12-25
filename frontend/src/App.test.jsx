import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import App from './App'
import { printHtml } from './components/printHtml'
import { click, server, type, until, startFakeServer } from './test/fakeServer'

startFakeServer()

const me = (changes) => ({ ...server.replies['GET /api/auth/me'], ...changes })
const signedIn = async () => { render(<App />); await screen.findByText('+ New ticket') }

it('registers, signs in and creates the first shop', async () => {
  const withShop = me()
  server.refuse('GET /api/auth/me', 401)
  render(<App />)
  fireEvent.click(await screen.findByText('Create a new account'))
  type('Full name', 'Sam')
  type('Email', 'sam@example.com')
  type('Password', 'password123')
  server.refuse('POST /api/auth/register', 409)
  click('Create account')
  expect((await screen.findByRole('alert')).textContent).toContain('already has an account')

  server.replies['POST /api/auth/register'] = undefined
  server.replies['GET /api/auth/me'] = { ...withShop, defaultShopId: null, shops: [] }
  click('Create account')
  expect(await screen.findByText('Welcome, Sam')).toBeTruthy()

  click('Create shop')
  expect(screen.getByText('Shop name is required.')).toBeTruthy()
  type(/^Shop name/, ' Tires ')
  server.replies['POST /api/shops'] = { id: 1 }
  server.replies['GET /api/auth/me'] = withShop
  click('Create shop')
  expect(await screen.findByText('+ New ticket')).toBeTruthy()
  expect(server.sent('/api/shops')[0].name).toBe('Tires')
})

it('goes back to signing in, and says when the server is down', async () => {
  server.refuse('GET /api/auth/me', 500)
  render(<App />)
  expect((await screen.findByRole('alert')).textContent).toContain('Cannot reach the server')
  click('Create a new account')
  expect(screen.queryByRole('alert')).toBeNull()
  click('I already have an account')
  expect(screen.getByText('Log in')).toBeTruthy()
})

it('joins a shop with a code', async () => {
  const withShop = me()
  server.replies['GET /api/auth/me'] = me({ defaultShopId: null, shops: [] })
  render(<App />)
  await screen.findByText('Join shop')
  click('Join shop')
  expect(screen.getByText('Join code is required.')).toBeTruthy()
  type(/^Join code/, 'abcd2345')
  server.replies['GET /api/auth/me'] = withShop
  click('Join shop')
  expect(await screen.findByText('+ New ticket')).toBeTruthy()
  expect(server.sent('/api/shops/join')).toEqual([{ code: 'ABCD2345' }])
})

it('opens each panel', async () => {
  await signedIn()
  for (const [name, content] of [['Inventory', 'Print reorder report'], ['Services', 'New service'], ['Reports', 'Revenue and profit'], ['Account settings', 'Log out']]) {
    click(new RegExp(name))
    expect(await screen.findByText(content)).toBeTruthy()
    expect(screen.getByRole('heading', { name })).toBeTruthy()
    expect(screen.queryByText('+ New ticket')).toBeNull()
  }
  click('Workflow')
  expect(await screen.findByText('+ New ticket')).toBeTruthy()
})

it('opens the page in the address, and follows the back button', async () => {
  window.location.hash = 'account-settings'
  render(<App />)
  expect(await screen.findByText('Log out')).toBeTruthy()
  window.location.hash = 'inventory'
  expect(await screen.findByText('Print reorder report')).toBeTruthy()
})

it('switches, adds and leaves shops', async () => {
  const two = [...me().shops, { id: 2, name: 'Second', joinCode: 'WXYZ2345' }]
  server.replies['GET /api/auth/me'] = me({ shops: two })
  await signedIn()
  click(/Shops/)
  click('Create or join a shop')
  expect(screen.getByText('Join shop')).toBeTruthy()
  click('Create or join a shop')
  click('Leave shop')
  await until(() => expect(server.sent('/leave')).toHaveLength(1))
  expect(confirm.mock.calls[0][0]).toContain('ABCD2345')
  expect(await screen.findByText('+ New ticket')).toBeTruthy()

  click(/Shops/)
  confirm.mockReturnValue(false)
  click('Leave shop')
  expect(server.sent('/leave')).toHaveLength(1)
  server.refuse('POST /api/shops/2/default', 500)
  fireEvent.change(screen.getByLabelText('Current shop'), { target: { value: '2' } })
  expect(await screen.findByText('Could not switch shops. Try again.')).toBeTruthy()
})

it('shows a changed column on the board', async () => {
  server.replies['GET /board'].columns.push({ id: 'b', name: 'Waiting' })
  server.replies['POST /board'] = (board) => { server.replies['GET /board'] = board }
  await signedIn()
  click(/Shops/)
  fireEvent.click(await screen.findByLabelText('Move Waiting up'))
  await until(() => expect(server.sent('/board')).toHaveLength(1))
  click('Workflow')
  const columns = () => screen.getAllByRole('region').map((c) => c.getAttribute('aria-label'))
  await until(() => expect(columns()).toEqual(['Estimate', 'Waiting', 'Working', 'Invoice']))
})

it('remembers the font size and logs out', async () => {
  await signedIn()
  click(/Account settings/)
  type(/^Font size/, '18px')
  expect(document.documentElement.style.fontSize).toBe('18px')
  expect(localStorage.getItem('fontSize')).toBe('18px')
  click('Log out')
  expect(await screen.findByText('Create a new account')).toBeTruthy()
  expect(server.sent('/api/auth/logout')).toHaveLength(1)
})

it('prints from a hidden frame and removes it afterwards', () => {
  printHtml('<p>hi</p>')
  const frame = document.querySelector('iframe')
  const page = { focus: vi.fn(), print: vi.fn() }
  Object.defineProperty(frame, 'contentWindow', { value: page })
  frame.onload()
  expect(page.print).toHaveBeenCalled()
  page.onafterprint()
  expect(document.querySelector('iframe')).toBeNull()
})
