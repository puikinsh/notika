import { NotikaApp } from '../main.js'

class ContactPage extends NotikaApp {
  constructor() {
    super()
    this.pageType = 'PAGES'
  }

  async init() {
    await super.init()
    const preview = document.createElement('dialog')
    preview.className = 'border p-4 rounded'
    preview.style.cssText =
      'background:var(--bs-body-bg);color:var(--bs-body-color);max-width:min(28rem,90vw);margin:auto'
    const title = document.createElement('h2')
    const summary = document.createElement('p')
    const compose = document.createElement('a')
    compose.className = 'btn btn-success'
    const close = document.createElement('button')
    close.type = 'button'
    close.className = 'btn btn-outline-secondary'
    close.onclick = () => preview.close()
    const actions = document.createElement('div')
    actions.className = 'd-flex gap-2'
    actions.append(compose, close)
    preview.append(title, summary, actions)
    document.body.append(preview)
    document.querySelectorAll('.contact-list').forEach((card) => {
      const name = card.querySelector('.contact-ad-hd h2').textContent.trim()
      const stats = [...card.querySelectorAll('.social-sn')].map((stat) =>
        stat.textContent.trim().replace(/\s+/g, ' ')
      )
      card.querySelectorAll('.conct-sc-ic a').forEach((link) => {
        link.addEventListener('click', (event) => {
          event.preventDefault()
          const lang = document.documentElement.lang
          const network = link.getAttribute('aria-label')
          title.textContent = name + ' · ' + network
          summary.textContent =
            card.querySelector('.ctn-ads').textContent + ' · ' + stats.join(' · ')
          compose.textContent = { es: 'Mensaje', ar: 'رسالة' }[lang] || 'Message'
          compose.href =
            'compose-email.html?' +
            new URLSearchParams({
              recipient: name.toLowerCase().replace(/\s+/g, '.') + '@example.test',
              subject: network,
            })
          close.textContent = { es: 'Cerrar', ar: 'إغلاق' }[lang] || 'Close'
          preview.showModal()
        })
      })
    })
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.contactPage = new ContactPage()
  })
} else {
  window.contactPage = new ContactPage()
}

export { ContactPage }
