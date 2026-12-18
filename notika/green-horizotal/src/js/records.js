// Read each template's own sample rows only when a record search needs them.
// A template keeps scripts and images inert. No sample markup enters the page.
const samples = new Map()
function readSamples(file, parse) {
  if (!samples.has(file)) {
    const rows = fetch(file, { mode: 'same-origin' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Sample data unavailable')
        const template = document.createElement('template')
        template.innerHTML = await response.text()
        return parse(template.content)
      })
      .catch(() => {
        samples.delete(file)
        return []
      })
    samples.set(file, rows)
  }
  return samples.get(file)
}

function localRows(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(data)) return data.filter((item) => item && typeof item.id === 'string')
  } catch {
    // When storage is disabled the original sample rows are still available.
  }
  return []
}

const label = (en, es, ar) => ({ es, ar })[document.documentElement.lang] || en
const textOf = (root, selector) => root.querySelector(selector)?.textContent.trim() || ''

export function sampleMail(row, i) {
  const name = row.querySelector('.email-sender').firstChild.textContent.trim()
  const subject = row.querySelector('.email-subject')
  return {
    id: 'sample' + i,
    sample: i,
    name,
    folder: 'inbox',
    address: name.toLowerCase().replace(/\s+/g, '.') + '@example.test',
    labels: ['label' + ([4, 0, 1, 3, 2, 4, 4, 1][i])],
    subject: subject.textContent.trim(),
    body: textOf(row, '.email-preview').replace(/^[—–]\s*/, ''),
    date: textOf(row, '.email-date'),
    star: !!row.querySelector('.email-star')?.matches('.starred,.fa-solid,.bi-star-fill'),
    read: !row.matches('.unread') && !subject.matches('.fw-bold,strong'),
  }
}

function sampleInbox() {
  return readSamples('inbox.html', (root) =>
    Array.from(root.querySelectorAll('.inbox-email-item'), sampleMail)
  )
}

export async function mailbox() {
  const messages = localRows('notika.mail.v1')
  if (messages.some((item) => item.sample === 0) && messages.some((item) => item.sample === 1)) {
    return messages
  }
  const ids = new Set(messages.map((item) => item.id))
  const seeds = await sampleInbox()
  return [...messages, ...seeds.filter((item) => !ids.has(item.id))]
}

window.dashboardMessageHref = ({ kind, messageId }) => {
  const id = encodeURIComponent(messageId)
  if (kind === 'mail') return 'view-email.html?message=' + id
  if (kind === 'chat') return 'index.html?chat=' + id + '#selected-chat-message'
  return null
}

function mailResults(messages) {
  return messages
    .filter((mail) => ['inbox', 'sent', 'archive'].includes(mail.folder) && !mail.draft && mail.previous !== 'drafts')
    .map((mail) => ({
      group: label('Mail', 'Correo', 'البريد'),
      title: mail.subject || mail.name,
      detail: [mail.name, mail.body].filter(Boolean).join(' · ').slice(0, 120),
      keywords: [mail.address, mail.body].join(' '),
      href: window.dashboardMessageHref({ kind: 'mail', messageId: mail.id }),
    }))
}

function chatResult(threadId, messageId, title, detail) {
  return {
    group: label('Chat', 'Chat', 'الدردشة'),
    title, detail,
    href: window.dashboardMessageHref({ kind: 'chat', threadId, messageId }),
  }
}

export function chatHistory() {
  return localRows('notika.chat.v1').filter((item) => typeof item.text === 'string')
}

function storeSamples() {
  return readSamples('index.html', (root) => {
    const inventory = Array.from(root.querySelectorAll('#inventory tbody tr'), (row) => ({
      id: row.cells[0].textContent.trim(),
      title: row.cells[1].textContent.trim(),
      price: row.cells[2].textContent.trim(),
    }))
    const messages = Array.from(root.querySelectorAll('.conversation-list > div'), (bubble, i) => ({
      id: 'sample' + i, name: textOf(bubble, '.fw-medium'), text: textOf(bubble, 'p'),
    }))
    return { inventory, messages }
  })
}

window.dashboardRecords = async () => {
  const [mail, { inventory = [], messages = [] }] = await Promise.all([mailbox(), storeSamples()])
  const products = inventory.map(({id, title, price}) => ({
    group: label('Products', 'Productos', 'المنتجات'),
    title,
    detail: id + ' · ' + price,
    href: 'index.html?product=' + encodeURIComponent(id) + '#inventory',
  }))
  const chat = [...messages, ...chatHistory()].map((item) =>
    chatResult('home', item.id, item.text, item.name)
  )
  return [...mailResults(mail), ...products, ...chat]
}
