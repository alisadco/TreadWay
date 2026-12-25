import { afterEach, describe, expect, it, vi } from 'vitest'
import { sum } from './Items'
import lineMath from './lineMath'
import { cleanVin, decodeVin } from './vin'
import { toReorder } from './printReorder'
import { escape } from './printHtml'

const part = { kind: 'part', qty: 4, price: 100 }
const labor = { kind: 'labor', qty: 0.133333, price: 150 }
const shop = { taxRate: 6, taxLabor: false }

describe('money', () => {
  it('turns a labor charge back into the exact amount', () => expect(sum([labor])).toBe(20))
  it('taxes parts but not labor', () => {
    expect(lineMath({}, [part, labor], shop, false)).toMatchObject({ net: 420, parts: 400, labor: 20, tax: 24, total: 444 })
  })
  it('applies a percent discount before tax', () => {
    const line = { extra: { kind: 'discount', value: 10, percent: true } }
    expect(lineMath(line, [part], shop, false)).toMatchObject({ net: 360, adjust: -40, total: 381.6 })
  })
  it('never goes below zero', () => {
    expect(lineMath({ price: 5, extra: { value: 50 } }, [], shop, false).total).toBe(0)
  })
  it('keeps the billed tax rate on an invoiced ticket', () => {
    expect(lineMath({ price: 100, extra: { rate: 4 } }, [], shop, true).tax).toBe(4)
  })
})

describe('VIN', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('cleans a scanned barcode', () => expect(cleanVin('I5tddk3eh3ds252632')).toBe('5TDDK3EH3DS252632'))
  it('rejects bad input', () => expect(cleanVin('123')).toBeNull())
  it('reads the fields NHTSA knows', async () => {
    const Results = [{ ModelYear: '2013', Make: 'TOYOTA', Model: 'Highlander', Trim: '' }]
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ Results }) }))
    expect(await decodeVin('5TDDK3EH3DS252632')).toEqual({ year: '2013', make: 'Toyota', model: 'Highlander' })
  })
})

describe('reports', () => {
  it('orders up to the max only when under the min', () => {
    const items = [{ quantity: 2, minQty: 4, maxQty: 12 }, { quantity: 4, minQty: 4, maxQty: 12 }]
    expect(toReorder(items).map((i) => i.order)).toEqual([10])
  })
  it('escapes printed text', () => expect(escape('<b>"&')).toBe('&lt;b&gt;&quot;&amp;'))
})
