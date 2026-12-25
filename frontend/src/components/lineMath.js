import { cents, sum } from './Items'

// line.price is the price before changes (the items' sum when there are items)
export default function lineMath(line, items, shop, invoiced) {
  const old = line.extra ?? {}
  const base = items.length ? sum(items) : Number(line.price) || 0
  const value = Math.max(0, Number(old.value) || 0)
  const amount = old.percent ? (base * value) / 100 : value
  const net = Math.max(0, cents(old.kind === 'surcharge' ? base + amount : base - amount))
  const labor = base > 0 ? cents((net * sum(items.filter((i) => i.kind === 'labor'))) / base) : 0
  // invoiced tickets keep the tax rate they were billed with
  const rate = invoiced && line.extra ? old.rate || 0 : Number(shop.taxRate) || 0
  const taxLabor = invoiced && line.extra ? !!old.taxLabor : !!shop.taxLabor
  const tax = cents(((taxLabor ? net : net - labor) * rate) / 100)
  return {
    net, tax, labor, parts: cents(net - labor), adjust: cents(net - base), total: cents(net + tax),
    extra: { base, kind: old.kind ?? 'discount', value, percent: !!old.percent, rate, taxLabor },
  }
}
