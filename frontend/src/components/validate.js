// The same rules as the API, so problems show up before anything is sent.
// Each rule takes a value and returns what is wrong with it, or ''.
const text = (value) => String(value ?? '').trim()

const required = (value) => (text(value) ? '' : 'is required')
const atMost = (length) => (value) => (String(value ?? '').length > length ? `can have at most ${length} characters` : '')
const matches = (regex, message) => (value) => (!text(value) || regex.test(text(value)) ? '' : message)
const number = ({ min = 0, max = 999999.99, decimals }) => (value) => {
  if (!text(value)) return ''
  const n = Number(value)
  if (!Number.isFinite(n)) return 'must be a number'
  if (n < min) return `must be ${min} or more`
  if (n > max) return `must be ${max} or less`
  if (decimals === 0 && !Number.isInteger(n)) return 'must be a whole number'
  const shifted = n * 10 ** decimals
  if (decimals && Math.abs(shifted - Math.round(shifted)) > 1e-6) return `can have at most ${decimals} decimal places`
  return ''
}

const email = matches(/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/, 'must look like name@example.com')
const phone = matches(/^[()+ .-]*(1[()+ .-]*)?[2-9]([()+ .-]*[0-9]){9}[()+ .-]*$/, 'must be a 10-digit US or Canadian number')
const state = matches(/^[A-Za-z]{2}$/, 'must be 2 letters, such as MI')
const zip = matches(/^(\d{5}(-\d{4})?|[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d)$/, 'must look like 48201, 48201-1234 or N9A 1A1')
const plate = matches(/^[A-Za-z0-9 .-]*$/, 'can only have letters and numbers')
const money = number({ decimals: 2 })
const stock = (min) => number({ min, max: 99999999.99, decimals: 2 })
const odometer = number({ max: 9999999, decimals: 0 })

// builds a function that returns { field: 'Label is wrong.' } for the fields that have a problem
const check = (fields) => (values) => {
  const errors = {}
  for (const [key, [label, ...rules]] of Object.entries(fields)) {
    const problem = rules.map((rule) => rule(values[key])).find(Boolean)
    if (problem) errors[key] = `${label} ${problem}.`
  }
  return errors
}

export const firstError = (errors) => Object.values(errors)[0] ?? ''

export const trimmed = (values) => Object.fromEntries(
  Object.entries(values).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value]))

export const loginErrors = check({
  email: ['Email', required, email],
  password: ['Password', required],
})

const registerFields = check({
  fullName: ['Full name', required, atMost(120)],
  email: ['Email', required, email, atMost(255)],
  password: ['Password', required, (value) => (value.length < 8 || value.length > 72 ? 'must have 8 to 72 characters' : '')],
})
export function registerErrors(values) {
  const errors = registerFields(values)
  if (!errors.password && new TextEncoder().encode(values.password).length > 72) {
    errors.password = 'Password is too long. Use fewer accented letters or emoji.'
  }
  return errors
}

export const shopErrors = check({
  name: ['Shop name', required, atMost(120)],
  phone: ['Phone', phone, atMost(30)],
  address: ['Address', atMost(200)],
})

export const joinErrors = check({
  code: ['Join code', required, matches(/^[A-Za-z0-9]{8}$/, 'must be 8 letters and numbers')],
})

export const profileErrors = check({
  address: ['Address', atMost(200)],
  phone: ['Phone', phone, atMost(30)],
  taxRate: ['Sales tax', required, number({ max: 30, decimals: 3 })],
})

export const customerErrors = check({
  firstName: ['First name', required, atMost(59)],
  lastName: ['Last name', atMost(60)],
  phone: ['Phone number', required, phone, atMost(30)],
  email: ['Email', email, atMost(255)],
  address: ['Address', atMost(200)],
  city: ['City', atMost(80)],
  state: ['State', state],
  zip: ['Zip code', zip],
})

const carFields = check({
  year: ['Year', required, number({ min: 1900, max: new Date().getFullYear() + 2, decimals: 0 })],
  make: ['Make', required, atMost(60)],
  model: ['Model', required, atMost(60)],
  trim: ['Trim', atMost(100)],
  plate: ['License plate', plate, atMost(10)],
  plateState: ['Plate state', state],
  odoIn: ['Odometer in', odometer],
  odoOut: ['Odometer out', odometer],
})
export function carErrors(car) {
  const errors = carFields(car)
  const vin = text(car.vin).replace(/[ -]/g, '').toUpperCase()
  // cars older than 1981 have shorter VINs
  const vinRule = Number(car.year) > 0 && Number(car.year) < 1981 ? /^[A-Z0-9]{1,17}$/ : /^[A-HJ-NPR-Z0-9]{17}$/
  if (vin && !vinRule.test(vin)) errors.vin = 'VIN must be 17 letters and numbers, without I, O or Q.'
  if (!errors.odoOut && text(car.odoIn) && text(car.odoOut) && Number(car.odoOut) < Number(car.odoIn)) {
    errors.odoOut = 'Odometer out can’t be lower than odometer in.'
  }
  return errors
}

const stockFields = check({
  name: ['Item name', required, atMost(200)],
  cost: ['Cost', required, money],
  price: ['Sell price', required, money],
  quantity: ['Stock', required, stock(-99999999.99)], // stock can run below zero
  minQty: ['Min', required, stock(0)],
  maxQty: ['Max', required, stock(0)],
})
export function stockErrors(item) {
  const errors = stockFields(item)
  if (!errors.minQty && !errors.maxQty && Number(item.maxQty) < Number(item.minQty)) {
    errors.maxQty = 'Max can’t be lower than min.'
  }
  return errors
}

// one row of the items table; an empty number counts as 0
export const itemErrors = check({
  name: ['Item name', required, atMost(200)],
  qty: ['Quantity', number({})],
  price: ['Price', number({})],
})

export function serviceErrors({ name, price, items, extra }) {
  const errors = check({ name: ['Service name', atMost(200)], price: ['Price', money] })({ name, price })
  const bad = items.map(itemErrors).map(firstError).find(Boolean)
  if (bad) errors.items = bad
  const adjustment = number({})(extra?.value)
  if (adjustment) errors.extra = `Discount or surcharge ${adjustment}.`
  else if (extra?.percent && extra.kind !== 'surcharge' && Number(extra.value) > 100) errors.extra = 'A discount can’t be more than 100%.'
  return errors
}

export const MAX_TICKET_SERVICES = 30
export const MAX_CATALOG = 200
const MAX_COLUMNS = 50 // on top of the built-in ones
const BUILT_IN_COLUMNS = 2 // Estimate and Invoice
const MAX_TAGS = 10

export const tagProblem = (name, tags) =>
  (tags.length >= MAX_TAGS ? `A ticket can have at most ${MAX_TAGS} tags.`
    : firstError(check({ name: ['Tag name', required, atMost(30)] })({ name })))

export const columnProblem = (name, columns) => {
  if (columns.length - BUILT_IN_COLUMNS >= MAX_COLUMNS) return `A board can have at most ${MAX_COLUMNS} columns.`
  if (columns.some((c) => c.name.toLowerCase() === text(name).toLowerCase())) return 'You already have a column with that name.'
  return firstError(check({ name: ['Column name', required, atMost(30)] })({ name }))
}

export const paymentProblem = (amount, balance) => {
  const n = Number(amount)
  if (!(n > 0 && n <= balance)) return `Enter an amount up to $${balance.toFixed(2)}.`
  return firstError(check({ amount: ['Amount', money] })({ amount }))
}
