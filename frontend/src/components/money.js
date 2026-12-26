const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const cents = (n) => Math.round(n * 100) / 100
/** What a list of parts, labor and other charges adds up to. */
export const sum = (items) => cents(items.reduce((t, i) => t + cents((Number(i.qty) || 0) * (Number(i.price) || 0)), 0))
export const money = (amount) => dollars.format(Number(amount) || 0)
