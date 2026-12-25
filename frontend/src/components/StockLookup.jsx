import { useState } from 'react'
import Icon from './Icon'
import findStock from './findStock'

const AMOUNTS = [1, 4] // one part, or a set of tires

// answers "do you have this, and how much?" and puts it on the ticket
export default function StockLookup({ stock, onAdd }) {
  const [query, setQuery] = useState('')
  const found = query.trim()
    ? findStock(stock, query).sort((a, b) => (b.quantity > 0) - (a.quantity > 0)) // in stock first
    : []

  return (
    <div className="stock-lookup">
      <div className="search">
        <Icon name="search" size={18} />
        <input type="search" aria-label="Look up stock" placeholder="Look up stock by name or tire size, such as 2256517"
          maxLength={100} autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {query.trim() && (
        <ul>
          {found.map((part) => (
            <li key={part.id}>
              <span>{part.name}</span>
              <strong>${Number(part.price).toFixed(2)}</strong>
              <span>{part.quantity > 0 ? `${part.quantity} in stock` : 'out of stock'}</span>
              {AMOUNTS.map((qty) => (
                <button className="btn-small" key={qty} type="button" aria-label={`Add ${qty} ${part.name}`} disabled={part.quantity < qty}
                  onClick={() => { setQuery(''); onAdd(part, qty) }}>Add {qty}</button>
              ))}
            </li>
          ))}
          {found.length === 0 && <li>No items match.</li>}
        </ul>
      )}
    </div>
  )
}
