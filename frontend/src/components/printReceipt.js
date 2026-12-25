const escape = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const money = (n) => `$${Number(n || 0).toFixed(2)}`
const row = (label, amount, cls = '') => `<tr class="${cls}"><td>${label}</td><td>${amount}</td></tr>`
const KINDS = { part: 'Part', labor: 'Labor', misc: 'Misc' }

// prints from a hidden frame, so only the receipt is on the page
export default function printReceipt({ shop, ticketId, customer, car, lines, total, tax, parts, labor, payments }) {
  const paid = payments.reduce((sum, p) => sum + Number(p.amount), 0)
  // one shaded heading per service, with its parts and labor under it
  const services = lines.map((line) => `<tbody><tr class="group"><td colspan="3">${escape(line.name)}</td><td>${money(line.price)}</td></tr>`
    + line.items.map((i) => `<tr class="item"><td>${escape(i.name)} <small>${KINDS[i.kind]}</small></td><td>${escape(Math.round(i.qty * 100) / 100)}${i.kind === 'labor' ? ' hr' : ''}</td><td>${money(i.price)}</td><td>${money(i.qty * i.price)}</td></tr>`).join('')
    + (line.adjust ? `<tr class="item"><td>Includes ${line.adjust < 0 ? 'discount' : 'surcharge'}</td><td></td><td></td><td>${line.adjust < 0 ? '-' : '+'}${money(Math.abs(line.adjust))}</td></tr>` : '')
    + '</tbody>').join('')
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  frame.srcdoc = `<!doctype html><meta charset="utf-8"><title>Receipt ${ticketId}</title>
<style>@page{size:A4;margin:15mm}body{font:12pt sans-serif;margin:0;color:#000}
.date{text-align:right}header{display:flex;gap:8mm;align-items:center;border-bottom:2px solid #000;padding-bottom:6mm}
img{width:35mm;height:35mm}h2{margin:0 0 2mm;font-size:22pt}table{width:100%;border-collapse:collapse;margin-top:6mm}
tr{break-inside:avoid}td,th{padding:2mm 3mm;vertical-align:top;text-align:right}td:first-child,th:first-child{text-align:left}
.lines{table-layout:fixed;print-color-adjust:exact;-webkit-print-color-adjust:exact}th{background:#222;color:#fff;font-size:10pt}
.group td{background:#eee;font-weight:bold}.item td{font-size:11pt;border-bottom:1px solid #ddd}.item td:first-child{padding-left:8mm}
small{color:#666;margin-left:2mm}.totals{width:90mm;margin-left:auto;break-inside:avoid}.strong td{border-top:2px solid #000;font-weight:bold}
.due td{border-top:2px solid #000;border-bottom:2px solid #000;font-weight:bold;font-size:14pt}
.thanks{text-align:center;margin-top:12mm}</style>
<div class="date">${escape(new Date().toLocaleString())}</div>
<header>${shop.logo ? `<img src="${escape(shop.logo)}" alt="">` : ''}
<div><h2>${escape(shop.name)}</h2><div>${escape(shop.address)}</div><div>${escape(shop.phone)}</div></div></header>
<p>Receipt for ticket #${ticketId}<br>${escape(customer?.name)}<br>${escape(car)}</p>
<table class="lines"><colgroup><col><col style="width:22mm"><col style="width:32mm"><col style="width:32mm"></colgroup>
<thead><tr><th>Description</th><th>Qty / Hrs</th><th>Unit price</th><th>Amount</th></tr></thead>${services}</table>
<table class="totals">${row('Parts and materials', money(parts))}${row('Labor', money(labor))}${row('Sales tax', money(tax))}
${row('Total', money(total), 'strong')}
${payments.map((p) => row(`${p.method === 'CARD' ? 'Card' : 'Cash'} payment, ${escape(p.date)}`, money(p.amount))).join('')}
${row('Amount paid', money(paid))}${row('Remaining balance', money(Math.max(0, total - paid)), 'due')}</table>
<p class="thanks">Thank you!</p>`
  frame.onload = () => {
    frame.contentWindow.onafterprint = () => frame.remove()
    frame.contentWindow.focus()
    frame.contentWindow.print()
  }
  document.body.append(frame)
}
