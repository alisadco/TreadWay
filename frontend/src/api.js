function csrfToken() {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

async function post(url, { body, json } = {}) {
  await fetch('/api/health') // makes sure the security token cookie exists
  const headers = { 'X-XSRF-TOKEN': csrfToken() }
  if (json) headers['Content-Type'] = 'application/json'
  return fetch(url, { method: 'POST', headers, body: json ? JSON.stringify(json) : body })
}

// uses the server's own explanation when it gives one
async function refusal(res, fallback) {
  const body = await res.json().catch(() => null)
  return new Error(body?.message || fallback)
}

export async function getMe() {
  const res = await fetch('/api/auth/me')
  if (res.status === 401) return null
  if (!res.ok) throw new Error('Cannot reach the server. Is Spring Boot running?')
  return res.json()
}

export async function login({ email, password }) {
  const res = await post('/api/auth/login', { body: new URLSearchParams({ email, password }) })
  if (res.status === 401) throw new Error('Wrong email or password.')
  if (!res.ok) throw new Error('Login failed. Check that the server is running.')
}

export async function register(values) {
  const res = await post('/api/auth/register', { json: values })
  if (res.status === 409) throw new Error('That email already has an account. Log in instead.')
  if (!res.ok) throw await refusal(res, 'Could not create the account. Check that the server is running.')
}

export async function logout() {
  const res = await post('/api/auth/logout')
  if (!res.ok) throw new Error('Could not log out. Try again.')
}

export async function createShop({ name, phone, address, logo }) {
  const res = await post('/api/shops', { json: { name, phone } })
  if (!res.ok) throw await refusal(res, 'Could not create the shop. Check the name and try again.')
  const { id } = await res.json()
  await ticketApi(id).saveProfile({ phone, address, logo })
}

export async function joinShop(code) {
  const res = await post('/api/shops/join', { json: { code } })
  if (res.status === 404) throw new Error('No shop has that code. Check it and try again.')
  if (!res.ok) throw await refusal(res, 'Could not join the shop. Try again.')
}

export async function selectShop(id) {
  const res = await post(`/api/shops/${id}/default`)
  if (!res.ok) throw new Error('Could not switch shops. Try again.')
}

export async function leaveShop(id) {
  const res = await post(`/api/shops/${id}/leave`)
  if (!res.ok) throw new Error('Could not leave the shop. Try again.')
}

let pendingSave = Promise.resolve() // saves run one at a time, in order

export async function getBoard(shopId) {
  await pendingSave.catch(() => {})
  const res = await fetch(`/api/shops/${shopId}/board`)
  if (!res.ok) throw new Error('Could not load the board. Refresh to try again.')
  return res.json()
}

export function saveBoard(shopId, board) {
  pendingSave = pendingSave.catch(() => {}).then(async () => {
    const res = await post(`/api/shops/${shopId}/board`, { json: board })
    if (!res.ok) throw await refusal(res, 'Your last board change was not saved.')
  })
  return pendingSave
}

export async function findCustomers(shopId, phone) {
  const res = await fetch(`/api/shops/${shopId}/customers?phone=${encodeURIComponent(phone)}`)
  if (!res.ok) throw new Error('Could not look up that phone number.')
  return res.json()
}

export async function getTickets(shopId) {
  const res = await fetch(`/api/shops/${shopId}/tickets`)
  if (!res.ok) throw new Error('Could not load tickets. Refresh to try again.')
  return res.json()
}

export function ticketApi(shopId) {
  const base = `/api/shops/${shopId}`
  async function send(path, body) {
    const res = await post(base + path, { json: body })
    if (!res.ok) throw await refusal(res, 'Could not save. Check the fields and try again.')
    return res.headers.get('content-type')?.includes('json') ? res.json() : null
  }
  async function read(path) {
    const res = await fetch(base + path)
    if (!res.ok) throw new Error('Could not load. Try again.')
    return res.json()
  }
  return {
    findCustomers: (phone) => read(`/customers?q=${encodeURIComponent(phone)}`),
    getCustomer: (id) => read(`/customers/${id}`),
    addCustomer: (customer) => send('/customers', customer),
    findCars: (plate) => read(`/cars?q=${encodeURIComponent(plate)}`),
    addCar: (customerId, car) => send(`/customers/${customerId}/cars`, car),
    addOwner: (customerId, carId) => send(`/customers/${customerId}/cars/${carId}`),
    editCustomer: (id, customer) => send(`/customers/${id}`, customer),
    removeCar: (customerId, carId) => send(`/customers/${customerId}/cars/${carId}/remove`),
    editCar: (id, car) => send(`/cars/${id}`, car),
    history: (key, id) => read(`/tickets?${key}=${id}`),
    inventory: () => read('/inventory'),
    saveItem: (item) => send('/inventory', item),
    deleteItem: (id) => send(`/inventory/${id}/delete`),
    revenue: (by, end) => read(`/reports/revenue?${new URLSearchParams({
      by, zone: Intl.DateTimeFormat().resolvedOptions().timeZone, ...(end && { end }),
    })}`),
    services: () => read('/services'),
    saveServices: (services) => send('/services', { services }),
    messages: (customerId) => read(`/customers/${customerId}/messages`),
    sendMessage: (customerId, body) => send(`/customers/${customerId}/messages`, { body }),
    setConsent: (customerId, agreed) => send(`/customers/${customerId}/consent`, { agreed }),
    profile: () => read('/profile'),
    saveProfile: (profile) => send('/profile', profile),
    saveTags: (id, tags) => send(`/tickets/${id}/tags`, { tags }),
    ticketServices: (id) => read(`/tickets/${id}/services`),
    payments: (id) => read(`/tickets/${id}/payments`),
    addPayment: (id, payment) => send(`/tickets/${id}/payments`, payment),
    removePayment: (id, paymentId) => send(`/tickets/${id}/payments/${paymentId}/delete`),
    newTicket: () => send('/tickets'),
    saveTicket: (id, ticket) => send(`/tickets/${id}`, ticket),
    deleteTicket: (id) => send(`/tickets/${id}/delete`),
  }
}
