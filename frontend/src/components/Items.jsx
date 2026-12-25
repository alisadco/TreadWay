import { FieldError } from './fields'
import { firstError, itemErrors } from './validate'

export const cents = (n) => Math.round(n * 100) / 100
export const sum = (items) => cents(items.reduce((t, i) => t + cents((Number(i.qty) || 0) * (Number(i.price) || 0)), 0))
const KINDS = { part: ['Part', 'Qty', 'Price'], labor: ['Labor', 'Hours', 'Rate'], misc: ['Misc', 'Qty', 'Price'] }

export default function Items({ items, stock, onChange, blockEmpty }) {
  function move(from, to) {
    const next = [...items]
    ;[next[from], next[to]] = [next[to], next[from]]
    onChange(next)
  }

  const edit = (n, changes) => onChange(items.map((item, i) => (i === n ? { ...item, ...changes } : item)))
  // hours = charge / rate, kept to 6 places so the subtotal comes out to the exact charge
  const hours = (charge, rate) => (rate > 0 ? Math.round((charge / rate) * 1e6) / 1e6 : 0)

  function type(item, n, key, value) {
    if (key === 'charge') return edit(n, { charge: value, qty: hours(value, item.price) })
    if (key === 'qty') return edit(n, { qty: value, charge: undefined })
    const keep = item.kind === 'labor' && item.charge > 0
    edit(n, keep ? { price: value, qty: hours(item.charge, value) } : { price: value })
  }

  const number = (item, n, key, label) => (
    <input type="number" min="0" step="any" aria-label={label} aria-invalid={itemErrors(item)[key] ? true : undefined}
      value={key === 'charge' ? item.charge ?? (sum([item]) || '') : item[key]}
      onChange={(e) => type(item, n, key, e.target.value === '' ? '' : Number(e.target.value))} />
  )
  return (
    <div className="items">
      {items.length > 0 && (
        <div className="items-table"><table>
          <thead><tr><th>Item</th><th>Hrs/Qty</th><th>Rate/Price</th><th>Charge ($)</th><th>Subtotal</th><th>Order</th><th /></tr></thead>
          <tbody>
            {items.map((item, n) => (
              <tr key={n}>
                <td><span className="item-name"><small>{KINDS[item.kind][0]}</small>
                  <input aria-label="Item name" maxLength={200} value={item.name} aria-invalid={itemErrors(item).name ? true : undefined}
                    onChange={(e) => edit(n, { name: e.target.value })} /></span>
                  <FieldError>{firstError(itemErrors(item))}</FieldError></td>
                <td>{number(item, n, 'qty', KINDS[item.kind][1])}</td>
                <td>{number(item, n, 'price', KINDS[item.kind][2])}</td>
                <td>{item.kind === 'labor' && number(item, n, 'charge', 'Charge')}</td>
                <td>${sum([item]).toFixed(2)}</td>
                <td className="move">
                  <button className="btn-icon" type="button" aria-label="Move up" disabled={n === 0} onClick={() => move(n, n - 1)}>↑</button>
                  <button className="btn-icon" type="button" aria-label="Move down" disabled={n === items.length - 1} onClick={() => move(n, n + 1)}>↓</button>
                </td>
                <td><button className="btn-icon" type="button" aria-label="Remove item" onClick={() => onChange(items.filter((_, i) => i !== n))}>×</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <select aria-label="Add a part from inventory" value="" onChange={(e) => {
        const part = stock.find((s) => String(s.id) === e.target.value)
        onChange([...items, { kind: 'part', inventoryId: part.id, name: part.name, qty: 1, price: part.price }])
      }}>
        <option value="" disabled>+ Part from inventory</option>
        {stock.map((s) => <option key={s.id} value={s.id} disabled={blockEmpty && s.quantity <= 0}>
          {s.name} ({s.quantity > 0 ? `${s.quantity} in stock` : 'out of stock'})</option>)}
      </select>
      {['labor', 'misc'].map((kind) => (
        <button key={kind} type="button" onClick={() => onChange([...items, { kind, name: KINDS[kind][0], qty: 1, price: kind === 'labor' ? 150 : 0 }])}>
          + {KINDS[kind][0]}
        </button>
      ))}
    </div>
  )
}
