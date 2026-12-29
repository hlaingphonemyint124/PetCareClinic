export function parseCsv(text) {
  const rows = [[]]
  let cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { rows.at(-1).push(cell); cell = '' }
    else if (c === '\n') { rows.at(-1).push(cell); rows.push([]); cell = '' }
    else if (c !== '\r') cell += c
  }
  rows.at(-1).push(cell)
  const [head, ...body] = rows.filter(r => r.some(v => v.trim()))
  return body.map(r => Object.fromEntries((head || []).map((h, i) => [h.replace('\uFEFF', '').trim(), (r[i] || '').trim()])))
}

export function downloadCsv(name, head, rows) {
  // A leading apostrophe stops spreadsheet programs running cell text as a formula
  const cell = v => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`
  const text = '\uFEFF' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n')
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: name })
  a.click()
  URL.revokeObjectURL(a.href)
}
