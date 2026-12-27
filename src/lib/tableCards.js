// Gives each table cell its column name, so CSS can show rows as cards on phones
const label = () => document.querySelectorAll('main table').forEach(table => {
  const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim())
  if (!heads.length) return
  table.classList.add('as-cards')
  table.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => {
    if (td.colSpan === 1 && td.dataset.label !== heads[i]) td.dataset.label = heads[i] || ''
  }))
})
let queued
new MutationObserver(() => { queued ||= requestAnimationFrame(() => { queued = 0; label() }) })
  .observe(document.body, { childList: true, subtree: true })
