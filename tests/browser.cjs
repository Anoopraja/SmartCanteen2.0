const { chromium } = require('playwright')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const assert = require('node:assert/strict')
;(async () => {
  const { makeApp } = await import('../backend/server.js')
  const tmp = mkdtempSync(join(tmpdir(), 'smartcanteen-browser-'))
  const { app, db } = makeApp({ dbPath: join(tmp, 'browser.db') })
  const server = await new Promise((r) => {
    const s = app.listen(0, '127.0.0.1', () => r(s))
  })
  const base = 'http://127.0.0.1:' + server.address().port
  process.env.ALLOWED_ORIGINS = base
  let browser
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox'],
      ...(process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {}),
    })
    const errors = []
    const student = await browser.newPage({
      viewport: { width: 390, height: 844 },
    })
    const vendor = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    })
    const admin = await browser.newPage({
      viewport: { width: 390, height: 844 },
    })
    for (const p of [student, vendor, admin])
      p.on('pageerror', (e) => errors.push(e.message))
    await student.goto(base)
    await student.getByRole('heading', { name: 'Today’s menu' }).waitFor()
    assert.equal(
      await student.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    )
    await student.getByRole('button', { name: 'Sign in', exact: true }).click()
    await student.getByRole('button', { name: 'Student sign up' }).click()
    await student.getByLabel('Full name').fill('Demo Student')
    await student.getByLabel('Email address').fill('student@browser.test')
    await student
      .getByLabel('Password', { exact: true })
      .fill('DemoStudent123!')
    await student.getByRole('button', { name: 'Create account' }).click()
    await student
      .getByText('Demo Student', { exact: true })
      .waitFor({ state: 'attached' })
    await student.getByRole('button', { name: 'My profile' }).click()
    await student.getByLabel('Full name').fill('Updated Student')
    await student.getByRole('button', { name: 'Save profile' }).click()
    await student
      .getByText('Updated Student', { exact: true })
      .waitFor({ state: 'attached' })

    await student
      .locator('.food-card')
      .filter({ hasText: 'Veg Samosa' })
      .getByRole('button', { name: 'Add', exact: true })
      .click()
    await student.getByRole('button', { name: /View order/ }).click()
    await student
      .getByRole('dialog')
      .getByRole('button', { name: 'Place order' })
      .click()
    await student.getByRole('heading', { name: 'My orders' }).waitFor()
    await student.getByText('Order placed', { exact: true }).waitFor()
    await student.reload()
    await student.getByRole('button', { name: 'My orders' }).click()
    await student.getByText('Order placed', { exact: true }).waitFor()
    await vendor.goto(base)
    await vendor.getByRole('button', { name: 'Sign in', exact: true }).click()
    await vendor.getByLabel('Email address').fill('vendor@smartcanteen.test')
    await vendor.getByLabel('Password', { exact: true }).fill('CanteenDemo123!')
    await vendor
      .getByRole('dialog')
      .locator('form')
      .getByRole('button', { name: 'Sign in' })
      .click()
    await vendor.getByRole('button', { name: 'Accept & prepare' }).click()
    await vendor.getByRole('button', { name: 'Mark ready' }).click()
    await student
      .getByText('Time to head to the canteen!')
      .waitFor({ timeout: 12000 })
    const code = await student.locator('.pickup b').textContent()
    await vendor.getByRole('button', { name: 'Confirm pickup' }).click()
    await vendor.getByLabel('Pickup code').fill(code)
    await vendor.getByRole('button', { name: 'Confirm collected' }).click()
    await student
      .getByText('Collected', { exact: true })
      .waitFor({ timeout: 12000 })
    await vendor.getByRole('button', { name: 'Manage menu' }).click()
    await vendor
      .locator('.vendor-menu-row')
      .filter({ hasText: 'Veg Samosa' })
      .getByRole('button', { name: 'Mark sold out' })
      .click()
    await student.getByRole('button', { name: 'Browse menu' }).click()
    await student
      .locator('.food-card')
      .filter({ hasText: 'Veg Samosa' })
      .getByText('Sold out', { exact: true })
      .waitFor({ timeout: 16000 })
    await student.getByRole('button', { name: 'Sign out' }).click()
    await student
      .getByRole('button', { name: 'Sign in', exact: true })
      .waitFor()
    assert.equal(
      await vendor.getByRole('button', { name: 'Users & staff' }).count(),
      0,
    )
    await admin.goto(base)
    await admin.getByRole('button', { name: 'Sign in', exact: true }).click()
    await admin.getByLabel('Email address').fill('admin@smartcanteen.test')
    await admin.getByLabel('Password', { exact: true }).fill('AdminDemo123!')
    await admin
      .getByRole('dialog')
      .locator('form')
      .getByRole('button', { name: 'Sign in' })
      .click()
    await admin.getByRole('heading', { name: 'Admin dashboard' }).waitFor()
    await admin.getByRole('button', { name: 'Users & staff' }).click()
    await admin.getByText('Updated Student', { exact: true }).waitFor()
    await admin.getByRole('button', { name: 'Add staff' }).click()
    await admin.getByRole('dialog').getByLabel('Full name').fill('Extra staff')
    await admin
      .getByRole('dialog')
      .getByLabel('Email address')
      .fill('extra@staff.test')
    await admin
      .getByRole('dialog')
      .getByLabel('Temporary password')
      .fill('StaffTestPassword!')
    await admin.getByRole('button', { name: 'Create staff account' }).click()
    await admin.getByText('Extra staff', { exact: true }).waitFor()
    assert.equal(
      await admin.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    )
    await admin.getByRole('button', { name: 'Manage menu' }).click()
    await admin.getByRole('button', { name: 'Edit Veg Samosa' }).click()
    await admin.getByLabel('Price (₹)').fill('20')
    await admin.getByRole('button', { name: 'Save changes' }).click()
    await admin
      .locator('.vendor-menu-row')
      .filter({ hasText: 'Veg Samosa' })
      .getByText(/₹20/)
      .waitFor()
    assert.equal(errors.length, 0, errors.join('\n'))
    if (process.env.SCREENSHOT_DIR) {
      const desk = await browser.newPage({
        viewport: { width: 1440, height: 1000 },
      })
      await desk.goto(base)
      await desk.getByRole('heading', { name: 'Today’s menu' }).waitFor()
      await desk.screenshot({
        path: join(process.env.SCREENSHOT_DIR, 'smartcanteen-desktop.png'),
        fullPage: true,
      })
      await student.screenshot({
        path: join(process.env.SCREENSHOT_DIR, 'smartcanteen-mobile.png'),
        fullPage: true,
      })
    }
    console.log(
      'Browser passed: student profile, mobile registration, cart, order, vendor pickup, logout, admin users/staff creation and menu editing; no page errors or mobile overflow.',
    )
  } finally {
    if (browser) await browser.close()
    await new Promise((r) => server.close(r))
    db.close()
    rmSync(tmp, { recursive: true, force: true })
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
