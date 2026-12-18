import { saveState, watchState } from './store-navigation.js'

// Render the chart and totals from the same five sample rows as the table.
export function initInventory(chart) {
  const search = document.getElementById('item-search')
  const sort = document.getElementById('item-sort')
  const count = document.getElementById('item-count')
  const lowOnly = document.getElementById('item-low')
  const key = 'notika.inventory.v1'
  const body = document.querySelector('#inventory tbody')
  if (!search || !sort || !body || !count || !lowOnly) return

  const items = Array.from(body.rows, (row) => ({
    row,
    id: row.cells[0].textContent.trim(),
    name: row.cells[1].textContent.trim(),
    stock: Number(row.cells[3].textContent),
    price: Number(row.cells[2].textContent.replace(/[$,]/g, ''))
  }))

  // Open the existing product view before mounting its restock control.
  for (const item of items) {
    const link = document.createElement('a')
    link.href = 'index.html?product=' + encodeURIComponent(item.id) + '#inventory'
    link.textContent = item.name
    item.row.cells[1].replaceChildren(link)
  }

  function update(persist = true) {
    const query = search.value.trim().toLowerCase()
    const matches = items.filter(
      (item) =>
        (!lowOnly.checked || item.stock < 5) &&
        (item.name.toLowerCase().includes(query) || item.id.includes(query))
    )
    if (sort.value !== 'recent') {
      const direction = sort.value === 'low' ? 1 : -1
      matches.sort((a, b) => direction * (a.price - b.price))
    }
    body.replaceChildren(...matches.map((item) => item.row))
    const total = matches.reduce((sum, item) => sum + item.price, 0)
    const lang = document.documentElement.lang
    const joiner = { en: ' of ', es: ' de ', ar: ' من ' }
    const label = { en: 'total', es: 'en total', ar: 'إجمالاً' }
    const sum = '$' + total.toLocaleString('en-US')
    count.textContent = matches.length
      ? matches.length + joiner[lang] + items.length + ' · ' + sum + ' ' + label[lang]
      : 'No items found. Try another name or ID.'
    chart.data.labels = matches.map((item) => item.name)
    chart.data.datasets[0].data = matches.map((item) => item.price)
    chart.update()
    if (persist) {
      saveState(key, {
        query: search.value,
        sort: sort.value,
        lowOnly: lowOnly.checked,
        items: matches.map(({ id, name, price, stock }) => ({ id, name, price, stock }))
      })
    }
  }

  window.addEventListener('legacychange', () => update(false))
  search.addEventListener('input', update)
  sort.addEventListener('change', update)
  lowOnly.addEventListener('change', update)
  watchState(key, (saved) => {
    search.value = typeof saved?.query === 'string' ? saved.query : ''
    sort.value = ['low', 'high'].includes(saved?.sort) ? saved.sort : 'recent'
    lowOnly.checked = saved?.lowOnly === true
    const url = new URL(location.href)
    const selected = items.find((item) => item.id === url.searchParams.get('product'))
    if (selected) {
      search.value = selected.id
      lowOnly.checked = false
      update(false)
      const slot = selected.row.cells[1]
      if (!slot.querySelector('[data-flow-message]')) {
        const follow = document.createElement('div')
        follow.dataset.flowMessage = JSON.stringify({
          kind: 'product',
          threadId: 'inventory',
          messageId: selected.id,
          title: selected.name
        })
        slot.append(follow)
      }
      selected.row.tabIndex = -1
      selected.row.classList.add('table-active')
      selected.row.focus({ preventScroll: true })
      selected.row.scrollIntoView({ block: 'center' })
      return
    }
    const fromAlert = url.searchParams.get('stock') === 'low'
    if (fromAlert) {
      search.value = ''
      lowOnly.checked = true
      url.searchParams.delete('stock')
      history.replaceState(history.state, '', url.href)
    }
    update(fromAlert)
  })
}
