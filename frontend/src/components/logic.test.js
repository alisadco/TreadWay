import { afterEach, describe, expect, it, vi } from 'vitest'
import { sum } from './money'
import lineMath from './lineMath'
import { cleanVin, decodeVin } from './vin'
import findStock from './findStock'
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

describe('finding stock', () => {
  const names = ['Michelin Defender 225/65R17 102H', 'Generic 225 65 17', 'P225/65R17 all season', 'Sport 225/45ZR17', 'Truck 245/70R19.5', 'Mud 33x12.50R20', 'Wiper blade 22 in']
  const find = (query) => findStock(names.map((name) => ({ name })), query).map((i) => names.indexOf(i.name))
  it.each(['2256517', '225/65R17', '225 65 17', '225/65/17', '225-65-17', '22565r17', 'P225/65 R17', '225/65zr17', '225/65', '225/65R', '225/65R1', '225 6'])(
    'finds every way of writing the size with %s', (query) => expect(find(query)).toEqual([0, 1, 2]))
  it.each([
    ['', [0, 1, 2, 3, 4, 5, 6]], ['225/', [0, 1, 2, 3]], ['2254517', [3]], ['24570195', []], ['2457019.5', [4]], ['33x12.50', [5]],
    ['2256517 michelin', [0]], ['defender 225/65r17', [0]], ['225/65 all season', [2]], ['225/65R17 102h', [0]], ['BLADE wiper', [6]], ['2256518', []],
  ])('finds the right items for "%s"', (query, expected) => expect(find(query)).toEqual(expected))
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
