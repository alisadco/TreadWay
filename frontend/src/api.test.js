import { expect, it } from 'vitest'
import * as api from './api'
import { server, startFakeServer } from './test/fakeServer'

startFakeServer()

it('sends the security token with every change', async () => {
  document.cookie = 'XSRF-TOKEN=a%3Db'
  await api.selectShop(1)
  expect(server.requests.at(-1).headers['X-XSRF-TOKEN']).toBe('a=b')
  document.cookie = 'XSRF-TOKEN=; max-age=0'
  await api.selectShop(1)
  expect(server.requests.at(-1).headers['X-XSRF-TOKEN']).toBe('')
})

it('knows when nobody is signed in', async () => {
  expect((await api.getMe()).fullName).toBe('Sam')
  server.refuse('GET /api/auth/me', 401)
  expect(await api.getMe()).toBeNull()
  server.refuse('GET /api/auth/me', 500)
  await expect(api.getMe()).rejects.toThrow('Cannot reach the server')
})

it.each([
  ['POST /api/auth/login', 401, () => api.login({}), 'Wrong email or password.'],
  ['POST /api/auth/login', 500, () => api.login({}), 'Login failed'],
  ['POST /api/auth/register', 409, () => api.register({}), 'already has an account'],
  ['POST /api/auth/register', 500, () => api.register({}), 'Could not create the account'],
  ['POST /api/auth/logout', 500, () => api.logout(), 'Could not log out'],
  ['POST /api/shops', 500, () => api.createShop({}), 'Could not create the shop'],
  ['POST /api/shops/join', 404, () => api.joinShop('x'), 'No shop has that code'],
  ['POST /api/shops/join', 500, () => api.joinShop('x'), 'Could not join the shop'],
  ['POST /api/shops/2/default', 500, () => api.selectShop(2), 'Could not switch shops'],
  ['POST /api/shops/2/leave', 500, () => api.leaveShop(2), 'Could not leave the shop'],
  ['GET /board', 500, () => api.getBoard(1), 'Could not load the board'],
  ['GET /tickets', 500, () => api.getTickets(1), 'Could not load tickets'],
  ['GET /inventory', 500, () => api.ticketApi(1).inventory(), 'Could not load'],
  ['POST /inventory', 500, () => api.ticketApi(1).saveItem({}), 'Could not save'],
])('%s failing with %i is explained', async (key, status, call, message) => {
  server.refuse(key, status)
  await expect(call()).rejects.toThrow(message)
})

it('prefers the server’s own explanation', async () => {
  server.refuse('POST /inventory', 400, 'Price must be 0 or more.')
  await expect(api.ticketApi(1).saveItem({})).rejects.toThrow('Price must be 0 or more.')
})

it('saves the profile of a shop it just created', async () => {
  server.replies['POST /api/shops'] = { id: 1 }
  await api.createShop({ name: 'Tires', phone: '3135550100', address: '1 Main', logo: '' })
  expect(server.sent('/api/shops')).toEqual([{ name: 'Tires', phone: '3135550100' }])
  expect(server.sent('/profile')).toEqual([{ phone: '3135550100', address: '1 Main', logo: '' }])
})

it('saves board changes one at a time, and still saves after a failure', async () => {
  const order = []
  let fail = true
  server.replies['POST /board'] = async ({ n }) => {
    order.push(`start ${n}`)
    await new Promise((done) => setTimeout(done, 5))
    order.push(`end ${n}`)
    const failed = fail
    fail = false
    return failed ? new Response('', { status: 500 }) : undefined
  }
  const first = api.saveBoard(1, { n: 1 })
  const second = api.saveBoard(1, { n: 2 })
  await expect(first).rejects.toThrow('Your last board change was not saved.')
  await second
  expect(order).toEqual(['start 1', 'end 1', 'start 2', 'end 2'])
})
