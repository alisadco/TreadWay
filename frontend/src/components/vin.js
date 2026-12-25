// a VIN is 17 characters and never uses I, O or Q; some barcodes put an extra I in front
export function cleanVin(text) {
  const vin = text.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^I(?=.{17}$)/, '')
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(vin) ? vin : null
}

// NHTSA's free vPIC database; returns only the fields it knows
export async function decodeVin(vin) {
  const res = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${vin}?format=json`)
  if (!res.ok) throw new Error('The VIN lookup is not responding. Try again.')
  const found = (await res.json()).Results?.[0] ?? {}
  const make = (found.Make ?? '').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
  const fields = { year: found.ModelYear, make: make.length <= 3 ? make.toUpperCase() : make, model: found.Model, trim: found.Trim }
  const known = Object.fromEntries(Object.entries(fields).filter(([, value]) => value))
  if (!known.make) throw new Error('No vehicle was found for that VIN. Check it and try again.')
  return known
}
