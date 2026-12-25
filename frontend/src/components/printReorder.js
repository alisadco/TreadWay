const escape = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// items below their minimum, with how many it takes to reach the maximum
export const toReorder = (items) => items.filter((i) => Number(i.quantity) < Number(i.minQty))
  .map((i) => ({ ...i, order: Math.round((i.maxQty - i.quantity) * 100) / 100 }))

export default function printReorder(shop, items) {
  const rows = items.map((i) => `<tr><td>${escape(i.name)}</td><td>${i.quantity}</td><td>${i.minQty}</td><td>${i.maxQty}</td><td><b>${i.order}</b></td></tr>`).join('')
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  frame.srcdoc = `<!doctype html><meta charset="utf-8"><title>Restock order</title>
<style>@page{size:A4;margin:15mm}body{font:12pt sans-serif}h1{font-size:18pt}table{width:100%;border-collapse:collapse;margin-top:6mm}
th,td{border:1px solid #999;padding:2mm 3mm;text-align:right}th:first-child,td:first-child{text-align:left}tr{break-inside:avoid}</style>
<h1>Restock order</h1><b>${escape(shop.name)}</b><br>${escape(shop.address)}<br>${escape(shop.phone)}<br>Date: ${escape(new Date().toLocaleDateString())}
<table><thead><tr><th>Item</th><th>On hand</th><th>Min</th><th>Max</th><th>Order qty</th></tr></thead><tbody>${rows}</tbody></table>
<p><b>Total units to order: ${Math.round(items.reduce((t, i) => t + i.order, 0) * 100) / 100}</b></p>`
  frame.onload = () => {
    frame.contentWindow.onafterprint = () => frame.remove()
    frame.contentWindow.focus()
    frame.contentWindow.print()
  }
  document.body.append(frame)
}
