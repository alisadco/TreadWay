const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const money = (amount) => dollars.format(Number(amount) || 0)
