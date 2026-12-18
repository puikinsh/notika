// Local demo preferences. Keep interactions usable when storage is disabled.
function readState(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

export function saveState(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // The current page still reflects the selection.
  }
}

export function watchState(key, render) {
  const sync = () => render(readState(key))
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key === key) sync()
  })
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) sync()
  })
  sync()
}


// Preserve the page shortcuts and add up to three matching local records.
function appendRecordSearch(input, list) {
  const clean = () => input.value.trim().toLowerCase()
  const query = clean()
  const action = document.createElement('button')
  action.type = 'button'
  action.className = 'dropdown-item text-wrap'
  action.dataset.recordSearch = ''
  action.textContent = ({
    es: 'Buscar registros y favoritos',
    ar: 'البحث في السجلات والمفضلة',
  })[document.documentElement.lang] || 'Search records and pins'
  action.onclick = () => {
    const value = input.value.trim()
    const dropdown = input.closest('.dropdown')
    if (dropdown?.querySelector('.dropdown-menu.show')) dropdown.querySelector('button')?.click()
    window.dashboardFlows.open(value)
  }
  list.prepend(action)
  if (query.length < 2) return
  window.dashboardRecords(query).then((rows) => {
    if (!action.isConnected || clean() !== query) return
    const matches = rows.filter((item) =>
      [item.title, item.detail, item.keywords].join(' ').toLowerCase().includes(query)
    )
    if (!matches.length) return
    list.querySelector('[role="status"]')?.remove()
    const links = matches.slice(0, 3).map((item) => {
      const link = document.createElement('a')
      link.className = 'dropdown-item text-truncate'
      link.href = item.href
      link.textContent = item.group + ' · ' + item.title
      link.translate = false
      return link
    })
    action.after(...links)
  })
}

// Use a foreground with sufficient contrast even for custom pale accents.
function applyAccent() {
  watchState('notika-desk-appearance-v1', (data) => {
    const root = document.documentElement
    const color = data?.accent
    if (typeof color !== 'string' || !/^#[a-f0-9]{6}$/i.test(color)) {
      root.removeAttribute('data-native-accent')
      root.style.removeProperty('--native-accent')
      root.style.removeProperty('--native-ink')
      return
    }
    const [r, g, b] = color
      .slice(1)
      .match(/../g)
      .map((pair) => {
        const n = parseInt(pair, 16) / 255
        return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
      })
    const brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b
    root.dataset.nativeAccent = color
    root.style.setProperty('--native-accent', color)
    root.style.setProperty('--native-ink', brightness > 0.179 ? '#000' : '#fff')
  })
}

function trackNotifications(toggle, badge, entries, action) {
  if (!toggle || !badge || !action || !entries.length) return
  const key = 'notika.notifications.v1'
  let read
  function render() {
    const unread = entries.filter((entry) => !read.has(entry.dataset.notice)).length
    badge.textContent = String(unread)
    badge.hidden = !unread
    toggle.setAttribute('aria-label', 'Notifications, ' + unread + ' unread')
    action.textContent = unread ? 'Mark all read' : 'Mark all unread'
    entries.forEach((entry) => {
      const seen = read.has(entry.dataset.notice)
      entry.classList.toggle('notice-read', seen)
      entry.setAttribute(
        'aria-label',
        (seen ? 'Read. ' : 'Unread. ') + entry.textContent.trim().replace(/\s+/g, ' ')
      )
    })
  }
  function save() {
    saveState(key, [...read])
    render()
  }
  watchState(key, (stored) => {
    read = new Set(Array.isArray(stored) ? stored : [])
    render()
  })
  entries.forEach((entry) =>
    entry.addEventListener('click', () => {
      read.add(entry.dataset.notice)
      save()
    })
  )
  action.addEventListener('click', (event) => {
    event.stopPropagation()
    if (entries.every((entry) => read.has(entry.dataset.notice))) read.clear()
    else entries.forEach((entry) => read.add(entry.dataset.notice))
    save()
  })
}

// Most native pages predate the Handlebars shell. Enhance their shared
// Bootstrap menus without needing separate copies of every action.
function connectNavigation() {
  const header = document.querySelector('.notika-header')
  if (!header) return
  applyAccent()
  const shortcuts = [
    ['index.html?tool=customize', 'Dashboard builder'],
    ['index.html?tool=theme', 'Theme customizer'],
    ['index.html?tool=analyst', 'Inventory analyst'],
    ['index.html?tool=projects', 'Projects'],
    ['index.html?tool=calendar', 'Calendar'],
    ['index.html?tool=sales', 'Sales'],
    ['index.html?tool=automations', 'Automations'],
    ['index.html?tool=team', 'Team'],
    ['index.html?tool=billing', 'Billing'],
    ['index.html?tool=usage', 'AI usage'],
    ['index.html?tool=templates', 'Page templates'],
    ['index.html?tool=api-adapters', 'API adapters'],
    ['index.html?tool=focus', 'Replenishment plan'],
    ['index.html?tool=report', 'Reports']
  ]
  const current = new URLSearchParams(location.search).get('tool')
  const active = shortcuts.some(([url]) => url === 'index.html?tool=' + current)
  const desktop = document.querySelector('.notika-navbar .navbar-nav')
  const mobile = document.querySelector('#mobileHomeMenu')?.closest('nav')

  // Reuse the native Home dropdown and offcanvas structure on every page.
  for (const nav of [desktop, mobile]) {
    const home = nav?.querySelector('a[href="index.html"]')?.closest('.nav-item')
    if (!home || nav.querySelector('[data-store-tools]')) continue
    const section = home.cloneNode(true)
    section.dataset.storeTools = ''
    const trigger = section.querySelector('.nav-link')
    const items = section.querySelector(nav === mobile ? '.nav' : '.dropdown-menu')
    trigger.classList.toggle('active', active)
    trigger.setAttribute('aria-expanded', 'false')
    if (active) home.querySelector('.nav-link').classList.remove('active')
    if (nav === mobile) {
      const collapse = section.querySelector('.collapse')
      collapse.id = 'mobileToolsMenu'
      collapse.classList.toggle('show', active)
      trigger.href = '#mobileToolsMenu'
      trigger.setAttribute('aria-controls', collapse.id)
      trigger.setAttribute('aria-expanded', String(active))
    } else {
      items.classList.add('store-tools-menu')
    }
    const label = trigger.querySelector('span')
    const icon = document.createElement('i')
    icon.className = 'fa-solid fa-gear' + (nav === mobile ? ' me-2' : '')
    icon.setAttribute('aria-hidden', 'true')
    if (nav === mobile) label.replaceChildren(icon, ' Tools')
    else {
      label.textContent = 'Tools'
      trigger.replaceChildren(icon, label)
    }
    items.replaceChildren()
    for (const [url, title] of shortcuts) {
      const link = document.createElement('a')
      link.href = url
      link.textContent = title
      if (url === 'index.html?tool=' + current) {
        link.setAttribute('aria-current', 'page')
        link.classList.add('active')
      }
      if (nav === mobile) {
        link.classList.add('nav-link', 'py-1')
        items.append(link)
      } else {
        link.classList.add('dropdown-item')
        const item = document.createElement('li')
        item.append(link)
        items.append(item)
      }
    }
    home.after(section)
  }

  const search = header.querySelector('.search-dropdown input')
  if (search) {
    search.setAttribute('aria-label', 'Find a page')
    search.placeholder = 'Find a page'
    search.closest('.dropdown').querySelector('button').setAttribute('aria-label', 'Search')
    const results = document.createElement('div')
    results.className = 'notika-dropdown-body'
    search.closest('.search-dropdown').append(results)
    const pages = new Map(shortcuts)
    document.querySelectorAll('.notika-navbar .dropdown-item[href$=".html"], .store-tools-menu a').forEach((link) => {
      pages.set(link.getAttribute('href'), link)
    })
    function filter() {
      const query = search.value.trim().toLowerCase()
      results.replaceChildren()
      for (const [url, source] of pages) {
        const name = source.textContent?.trim() || source
        if (!name.toLowerCase().includes(query)) continue
        const link = document.createElement('a')
        link.href = url
        link.className = 'dropdown-item'
        link.textContent = name
        results.append(link)
      }
      if (!results.childElementCount) {
        const empty = document.createElement('div')
        empty.className = 'dropdown-header'
        empty.textContent = 'No matching pages'
        empty.setAttribute('role', 'status')
        results.append(empty)
      }
      appendRecordSearch(search, results)
    }
    search.addEventListener('input', filter)
    search.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault()
        const result = results.querySelector('a') || results.querySelector('button')
        result?.click()
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        results.querySelector('button, a')?.focus()
      }
    })
    filter()
  }

  header.querySelectorAll('.notika-dropdown-header').forEach((title) => {
    const menu = title.closest('.dropdown')
    const toggle = menu?.querySelector('button')
    if (!toggle) return
    const name = title.textContent.trim()
    toggle.setAttribute('aria-label', name)
    const badge = toggle.querySelector('.notika-badge')
    const entries = [...menu.querySelectorAll('.notika-dropdown-item')]
    const footer = menu.querySelector('.notika-dropdown-footer a')
    if (toggle.querySelector('.fa-bell')) {
      const notice = [
        ['tasks', 'Team tasks', 'Review the latest store tasks.', 'index.html#store-tasks'],
        [
          'stock',
          'Low stock',
          'Check products with fewer than five units.',
          'index.html?stock=low#inventory'
        ],
        ['mail', 'Inbox', 'Review incoming messages.', 'inbox.html']
      ]
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'btn btn-sm btn-light'
      title.classList.add('d-flex', 'align-items-center', 'justify-content-between')
      title.append(button)
      entries.slice(0, notice.length).forEach((entry, i) => {
        const [id, label, description, href] = notice[i]
        entry.dataset.notice = id
        entry.href = href
        entry.classList.add('dropdown-item')
        const heading = entry.querySelector('h6')
        const detail = entry.querySelector('p')
        if (heading) heading.textContent = label
        if (detail) detail.textContent = description
      })
      trackNotifications(toggle, badge, entries.slice(0, notice.length), button)
      if (footer) footer.textContent = 'Notification examples'
    }
    if (menu.querySelector('.task-item')) {
      if (badge) badge.textContent = String(menu.querySelectorAll('.task-item').length)
      if (footer) {
        footer.href = 'index.html?tool=projects'
        footer.textContent = 'Open project board'
      }
    }
    if (toggle.querySelector('.fa-message, .fa-comments') && footer) footer.href = 'index.html#chat-messages'
    if (toggle.querySelector('.fa-envelope') && badge) badge.textContent = String(entries.length)
  })
}

connectNavigation()
