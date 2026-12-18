// Run from the repository root after installing Playwright and building the site.
import console from 'node:console'
import { URL } from 'node:url'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve, sep } from 'node:path'

const { chromium } = createRequire(resolve('browser-tests/package.json'))('playwright')
const browser = await chromium.launch()
const root = resolve('dist')
const origin = 'http://127.0.0.1:4144'
const errors = []
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 880 },
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(4500)
    page.on('pageerror', (e) => {
      console.error(e.message)
      errors.push(e.message)
    })
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url())
      const file = resolve(root, '.' + decodeURIComponent(url.pathname))
      if (url.origin !== origin || !file.startsWith(root + sep)) return route.abort()
      return route.fulfill({ path: file })
    })
    const go = (path) => page.goto(origin + '/' + path + '.html')
    const locate = (selector) => page.locator(selector).first()
    const click = (selector) => locate(selector).click()
    const fill = (selector, text) => locate(selector).fill(text)
    // Start outside the inbox so this also exercises a browser with no seeded storage.
    await go('buttons')
    const findRecord = async (term) => {
      await page.keyboard.press('Control+k')
      await fill('.flow-finder input', term)
      await page.locator('.flow-result').filter({ hasText: term }).first().click()
    }
    await findRecord('Huawei Ascend P6')
    await page.waitForURL(origin + '/index.html?product=4556#inventory')
    await page.locator('#inventory tbody tr').filter({ hasText: 'Huawei Ascend P6' }).first().waitFor()
    await findRecord('Team lunch')
    const message = origin + '/view-email.html?message=sample2'
    await page.waitForURL(message)
    await click('[data-flow-message] button.flow-task')
    await fill('dialog.task-editor input[name=title]', 'Check the original email')
    await click('dialog.task-editor button[type=submit]')
    await click('[data-flow-message] a.flow-task')
    await click('dialog.task-editor a[href]')
    await page.waitForURL(message)
    await locate('[data-flow-message] a.flow-task').waitFor()
    await go('buttons')
    await findRecord('Perfect! Everything')
    const chat = origin + '/index.html?chat=sample2#selected-chat-message'
    await page.waitForURL(chat)
    const bubble = '[data-flow-message*="sample2"]'
    await click(bubble + ' button.flow-event')
    await click('dialog.event-editor button[type=submit]')
    await click(bubble + ' a.flow-event')
    await click('dialog.event-editor a[href]')
    await page.waitForURL(chat)
    await locate(bubble + ' a.flow-event').waitFor()

    await go('inbox')
    await click('#selectAll')
    assert(await locate('.inbox-email-item input').isChecked())
    await click('#selectAll')
    await click('.inbox-email-item a:visible')
    await click('.view-email-actions a')
    await page.waitForURL(/compose-email[.]html[?]reply=/)
    await fill('.compose-form textarea', '<b>local draft</b>')
    await click('.compose-actions .btn-outline-secondary')
    await page.waitForURL(/folder=drafts/)
    assert.equal(
      await page.evaluate(async () => {
        const records = await globalThis.dashboardRecords('local draft')
        return JSON.stringify(records).includes('local draft')
      }),
      false,
    )
    await page.reload()
    await click('.inbox-email-item a:visible')
    await page.waitForURL(/compose-email[.]html[?]message=/)
    assert.equal(
      await locate('.compose-form textarea').evaluate((el) => el.value || el.innerText),
      '<b>local draft</b>'
    )
    await click('.compose-actions .btn-success')
    await page.waitForURL(/folder=sent/)
    await page.reload()
    assert.match(await locate('.inbox-email-item .email-preview').textContent(), /local draft/)
    assert.equal(await locate('.inbox-email-item .email-preview').locator('b').count(), 0)
    console.log('Mail passed at', width)
    await go('inbox')
    await fill('.inbox-search-bar input', 'budget')
    assert.equal(await page.locator('.inbox-email-item').count(), 1)
    await click('#selectAll')
    await click('.inbox-toolbar button[title=Archive]')
    assert.equal(await page.locator('.inbox-email-item').count(), 0)
    await click('a[href*="folder=archive"]')
    await page.waitForURL(/folder=archive/)
    assert.equal(await page.locator('.inbox-email-item').count(), 1)
    assert.match(await locate('.inbox-email-item .email-subject').textContent(), /Budget/)
    await go('index-4')
    const order = page.waitForEvent('download')
    await click('.recent-post-items:has(#inventoryForecastChart) button')
    assert.equal((await order).suggestedFilename(), 'purchase-order.csv')
    await click('.recent-post-signle a[href^="compose-email.html?"]')
    await page.waitForURL(/compose-email[.]html[?].*recipient=/)
    assert.equal(await locate('.compose-field input').inputValue(), 'emma.wilson@example.test')
    await go('contact')
    await click('.conct-sc-ic a')
    assert.equal(await page.locator('dialog[open]').count(), 1)
    await click('dialog[open] a')
    await page.waitForURL(/compose-email[.]html[?].*recipient=/)
    assert.match(await locate('.compose-field input').inputValue(), /@example.test/)

    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
