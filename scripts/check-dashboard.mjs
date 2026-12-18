/* global URL, document, innerWidth, console, localStorage, window, PageTransitionEvent */
// Run from the repository root with node scripts/check-dashboard.mjs after
// installing browser-tests dependencies and Chromium. No remote requests.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve, sep } from 'node:path'

const { chromium } = createRequire(new URL('../browser-tests/package.json', import.meta.url))('playwright')
const root = resolve('dist')
const host = 'http://dashboard.test/'
const browser = await chromium.launch()
const errors = []
try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: 'reduce',
      serviceWorkers: 'block'
    })
    page.setDefaultTimeout(5500)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url())
      const path = resolve(root, '.' + decodeURIComponent(url.pathname))
      if (url.origin !== new URL(host).origin || !path.startsWith(root + sep)) return route.abort()
      return route.fulfill({ path })
    })
    await page.goto(host + 'index.html')
    const bell = page.getByRole('button', { name: 'Notifications, 3 unread' })
    await bell.click()
    const mark = page.getByRole('button', { name: 'Mark all read' })
    const bounds = await mark.boundingBox()
    assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width)
    await mark.click()
    await page.reload()
    await page.getByRole('button', { name: 'Notifications, 0 unread' }).click()
    await page.getByRole('button', { name: 'Mark all unread' }).click()
    await page.locator('[data-notice=stock]').click()
    await page.getByRole('button', { name: 'Notifications, 2 unread' }).waitFor()
    await checkDashboard(page)
    await page.goto(host + 'form-elements.html')
    await page.locator('#darkMode').check()
    assert.equal(await page.locator('html').getAttribute('data-bs-theme'), 'dark')
    await page.locator('.legacy-trigger').click()
    await page.locator('#legacy-prefs label:has(input[value="ar"])').click()
    await page.goto(host + 'index.html')
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl')
    assert.equal(await page.locator('html').getAttribute('data-bs-theme'), 'dark')
    await page.locator('[data-notice=stock]').waitFor({ state: 'attached' })
    await page.locator('#todo-input-text').fill('Dashboard')
    await page.locator('#todo-btn-submit').click()
    await page.locator('#todo-list label').filter({ hasText: 'Dashboard' }).waitFor()
    if (width < 992) {
      await page.locator('[data-bs-target="#mobileNavOffcanvas"]').click()
      await page.locator('#mobileNavOffcanvas.show').waitFor()
    }
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Page overflow at ' + width
    )
    await page.close()
    console.log('Dashboard interactions verified at ' + width)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

async function checkDashboard(page) {
  await page.waitForURL(/index.html#inventory$/)
  await page.waitForFunction(() => document.querySelector('#item-low').checked)
  assert.equal(await page.locator('#inventory tbody tr').count(), 2)
  await page.locator('#item-search').fill('Samsung')
  await page.locator('#item-sort').selectOption('high')
  assert.equal(await page.locator('#inventory tbody tr').count(), 1)
  await page.locator('#todo-input-text').fill('Check supplier')
  await page.locator('#todo-btn-submit').click()
  await page.locator('#todo-list .todo-delete').first().click()
  await page.reload()
  await page.getByText('Check supplier', { exact: true }).waitFor()
  const taskLink = await page
    .getByRole('link', { name: 'Edit on the project board: Check supplier' })
    .getAttribute('href')
  assert.match(taskLink, /^index\.html\?tool=projects&project=project-website&task=task-native-\d+$/)
  assert.equal(await page.locator('#item-search').inputValue(), 'Samsung')
  assert.equal(await page.locator('#item-sort').inputValue(), 'high')
  assert.ok(await page.locator('#item-low').isChecked())
  const items = await page.evaluate(() => JSON.parse(localStorage.getItem('notika.inventory.v1')).items)
  assert.deepEqual(items, [{ id: '5667', name: 'Samsung Galaxy Alpha', price: 870, stock: 2 }])
  await page.evaluate(() => {
    localStorage.setItem('notika.inventory.v1', JSON.stringify({ query: '', sort: 'low', lowOnly: false }))
    localStorage.setItem(
      'notika.dashboard.todos.v1',
      JSON.stringify([{ id: 9, text: 'Sync me', completed: true, projectTask: { stage: 'done' } }])
    )
    localStorage.setItem('notika-desk-appearance-v1', JSON.stringify({ accent: '#8b2366' }))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  assert.equal(await page.locator('html').getAttribute('data-native-accent'), '#8b2366')
  assert.equal(await page.locator('#inventory tbody tr').count(), 5)
  await page.locator('#todo-9').uncheck()
  const task = await page.evaluate(() => JSON.parse(localStorage.getItem('notika.dashboard.todos.v1'))[0])
  assert.equal(task.id, 9)
  assert.deepEqual(task.projectTask, { stage: 'done' })
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const input = page.getByRole('textbox', { name: 'Find a page' })
  await input.fill('data table')
  await input.press('Enter')
  await page.waitForURL(/data-table.html$/)
  await page.getByRole('button', { name: 'Notifications, 2 unread' }).waitFor()
  assert.ok((await page.locator('a[href="index.html?tool=customize"]').count()) >= 1)
  const mobile = page.viewportSize().width < 992
  if (mobile) await page.locator('[data-bs-target="#mobileNavOffcanvas"]').click()
  const menu = page.locator(mobile ? '#mobileNavOffcanvas [data-store-tools]' : '.notika-navbar [data-store-tools]')
  await menu.locator(':scope > a').click()
  await menu.locator('a[href="index.html?tool=templates"]').click()
  await page.waitForURL(/index\.html\?tool=templates$/)
  assert.equal(await page.locator('[data-widget-title]').count(), 5)
  assert.equal(await page.locator('[data-store-tools] [aria-current=page]').count(), 2)
}
