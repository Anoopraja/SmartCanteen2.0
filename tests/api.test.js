import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeApp } from '../backend/server.js'

function client(base) {
  let cookie = ''
  return async (path, method = 'GET', body, headers = {}) => {
    const r = await fetch(base + path, {
      method,
      headers: {
        ...(cookie ? { cookie } : {}),
        ...(method === 'GET' ? {} : { 'content-type': 'application/json' }),
        ...headers,
      },
      ...(method === 'GET' ? {} : { body: JSON.stringify(body ?? {}) }),
    })
    const c = r.headers.get('set-cookie')
    if (c) cookie = c.split(';')[0]
    return { status: r.status, body: await r.json(), cookie: c }
  }
}
async function listen(app) {
  return await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s))
  })
}
test('real HTTP: authentication, secure pricing, tenant isolation, vendor workflow, availability and persistence', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'smartcanteen-')),
    dbPath = join(dir, 'test.db')
  const runtime = makeApp({ dbPath })
  let server = await listen(runtime.app)
  try {
    const base = 'http://127.0.0.1:' + server.address().port + '/api',
      a = client(base),
      b = client(base),
      v = client(base),
      anon = client(base)
    assert.equal((await anon('/orders')).status, 401)
    const menu = (await anon('/menu')).body.menu
    assert.ok(menu.length >= 8)
    const item = menu[0]
    const signup = await a('/auth/register', 'POST', {
      name: 'Student A',
      email: 'a@test.invalid',
      password: 'TestPassword123!',
      role: 'vendor',
    })
    assert.equal(signup.status, 200)
    assert.equal(signup.body.user.role, 'student')
    assert.match(signup.cookie, /HttpOnly/i)
    assert.match(signup.cookie, /SameSite=Lax/i)
    assert.equal(signup.body.user.password, undefined)
    assert.equal(
      (
        await b('/auth/register', 'POST', {
          name: 'Student B',
          email: 'b@test.invalid',
          password: 'TestPassword123!',
        })
      ).status,
      200,
    )
    assert.equal(
      (
        await v('/auth/login', 'POST', {
          email: 'vendor@smartcanteen.test',
          password: 'CanteenDemo123!',
        })
      ).body.user.role,
      'vendor',
    )
    assert.equal((await a('/vendor/orders')).status, 403)
    assert.equal(
      (await v('/orders', 'POST', { items: [{ id: item.id, qty: 1 }] })).status,
      403,
    )
    assert.equal(
      (
        await a(
          '/orders',
          'POST',
          { items: [{ id: item.id, qty: 1 }] },
          { origin: 'https://evil.invalid' },
        )
      ).status,
      403,
    )
    assert.equal(
      (await a('/orders', 'POST', { items: [{ id: item.id, qty: 11 }] }))
        .status,
      400,
    )
    const placed = await a('/orders', 'POST', {
      items: [{ id: item.id, qty: 2, price: 1 }],
      total: 1,
      note: 'Test only',
    })
    assert.equal(placed.status, 201)
    assert.equal(placed.body.order.total, item.price * 2)
    assert.equal(placed.body.order.pickupCode, undefined)
    const id = placed.body.order.id
    assert.equal((await b('/orders')).body.orders.length, 0)
    assert.equal((await b('/orders/' + id + '/cancel', 'POST')).status, 404)
    assert.equal(
      (await a('/vendor/orders/' + id, 'PATCH', { status: 'preparing' }))
        .status,
      403,
    )
    assert.equal(
      (await v('/vendor/orders/' + id, 'PATCH', { status: 'ready' })).status,
      409,
    )
    assert.equal(
      (await v('/vendor/orders/' + id, 'PATCH', { status: 'preparing' }))
        .status,
      200,
    )
    assert.equal((await a('/orders/' + id + '/cancel', 'POST')).status, 409)
    assert.equal(
      (await v('/vendor/orders/' + id, 'PATCH', { status: 'ready' })).status,
      200,
    )
    const ready = (await a('/orders')).body.orders[0]
    assert.equal(ready.status, 'ready')
    assert.match(ready.pickupCode, /^[0-9]{4}$/)
    assert.equal(
      (await v('/vendor/orders')).body.orders[0].pickupCode,
      undefined,
    )
    assert.equal(
      (
        await v('/vendor/orders/' + id, 'PATCH', {
          status: 'collected',
          code: '0000',
        })
      ).status,
      400,
    )
    assert.equal(
      (
        await v('/vendor/orders/' + id, 'PATCH', {
          status: 'collected',
          code: ready.pickupCode,
        })
      ).status,
      200,
    )
    assert.equal((await a('/orders')).body.orders[0].status, 'collected')
    const cancel = (
      await a('/orders', 'POST', { items: [{ id: item.id, qty: 1 }] })
    ).body.order.id
    assert.equal((await a('/orders/' + cancel + '/cancel', 'POST')).status, 200)
    assert.equal(
      (await v('/vendor/menu/' + item.id, 'PATCH', { available: false }))
        .status,
      200,
    )
    assert.equal(
      (await a('/orders', 'POST', { items: [{ id: item.id, qty: 1 }] })).status,
      409,
    )
    assert.equal(
      (
        await v('/vendor/menu', 'POST', {
          name: 'Test juice',
          category: 'Drinks',
          price: 20,
          minutes: 3,
          emoji: '🧃',
        })
      ).status,
      201,
    )
    assert.equal(
      (await a('/menu')).body.menu.some((m) => m.name === 'Test juice'),
      true,
    )
    assert.equal((await a('/auth/logout', 'POST')).status, 200)
    assert.equal((await a('/auth/me')).status, 401)
  } finally {
    await new Promise((r) => server.close(r))
    runtime.db.close()
  }
  try {
    const next = makeApp({ dbPath })
    server = await listen(next.app)
    try {
      const a = client('http://127.0.0.1:' + server.address().port + '/api')
      assert.equal(
        (
          await a('/auth/login', 'POST', {
            email: 'a@test.invalid',
            password: 'TestPassword123!',
          })
        ).status,
        200,
      )
      const o = (await a('/orders')).body.orders
      assert.ok(o.some((x) => x.status === 'collected'))
      assert.ok(o.some((x) => x.status === 'cancelled'))
    } finally {
      await new Promise((r) => server.close(r))
      next.db.close()
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('hosted demo rejects real email domains and accepts test identities', async () => {
  const runtime = makeApp({ dbPath: ':memory:', demoMode: true })
  const server = await listen(runtime.app)
  try {
    const a = client('http://127.0.0.1:' + server.address().port + '/api')
    assert.equal(
      (
        await a('/auth/register', 'POST', {
          name: 'Real Email',
          email: 'someone@example.com',
          password: 'DemoTestPassword!',
        })
      ).status,
      400,
    )
    assert.equal(
      (
        await a('/auth/register', 'POST', {
          name: 'Synthetic',
          email: 'student@college.test',
          password: 'DemoTestPassword!',
        })
      ).status,
      200,
    )
  } finally {
    await new Promise((r) => server.close(r))
    runtime.db.close()
  }
})

test('three roles: student self-profile, staff operations, admin-only account administration', async () => {
  const runtime = makeApp({ dbPath: ':memory:' })
  const server = await listen(runtime.app)
  try {
    const base = 'http://127.0.0.1:' + server.address().port + '/api'
    const student = client(base),
      otherSession = client(base),
      vendor = client(base),
      admin = client(base),
      staff = client(base)
    const studentReg = await student('/auth/register', 'POST', {
      name: 'Student original',
      email: 'role-test@college.test',
      password: 'TestPassword123!',
      role: 'admin',
      isActive: false,
    })
    const studentId = studentReg.body.user.id
    assert.equal(studentReg.body.user.role, 'student')
    assert.equal(studentReg.body.user.isActive, true)
    assert.equal((await student('/admin/users')).status, 403)
    assert.equal((await student('/vendor/orders')).status, 403)
    assert.equal(
      (
        await student('/profile', 'PATCH', {
          name: 'Student updated',
          phone: '9876543210',
          role: 'admin',
          id: 'x',
          email: 'evil@test.invalid',
        })
      ).status,
      200,
    )
    const profile = (await student('/profile')).body.user
    assert.equal(profile.name, 'Student updated')
    assert.equal(profile.role, 'student')
    assert.equal(profile.email, 'role-test@college.test')
    assert.equal(profile.phone, '9876543210')
    assert.equal(profile.id, studentId)
    assert.equal(
      (
        await otherSession('/auth/login', 'POST', {
          email: profile.email,
          password: 'TestPassword123!',
        })
      ).status,
      200,
    )
    assert.equal(
      (
        await student('/profile/password', 'POST', {
          currentPassword: 'wrong',
          newPassword: 'NewPass123!',
        })
      ).status,
      401,
    )
    assert.equal(
      (
        await student('/profile/password', 'POST', {
          currentPassword: 'TestPassword123!',
          newPassword: 'NewPass123!',
        })
      ).status,
      200,
    )
    assert.equal((await otherSession('/auth/me')).status, 401)
    assert.equal((await student('/auth/me')).status, 200)
    assert.equal(
      (
        await vendor('/auth/login', 'POST', {
          email: 'vendor@smartcanteen.test',
          password: 'CanteenDemo123!',
        })
      ).body.user.role,
      'vendor',
    )
    assert.equal((await vendor('/admin/users')).status, 403)
    assert.equal(
      (
        await admin('/auth/login', 'POST', {
          email: 'admin@smartcanteen.test',
          password: 'AdminDemo123!',
        })
      ).body.user.role,
      'admin',
    )
    const list = (await admin('/admin/users')).body.users
    assert.ok(
      list.some((u) => u.role === 'admin') &&
        list.some((u) => u.role === 'vendor') &&
        list.some((u) => u.id === studentId),
    )
    assert.ok(list.every((u) => !('password' in u) && !('passwordHash' in u)))
    const adminId = list.find((u) => u.role === 'admin').id
    assert.equal(
      (await admin('/admin/users/' + adminId, 'PATCH', { isActive: false }))
        .status,
      403,
    )
    assert.equal(
      (await admin('/admin/users/' + studentId, 'PATCH', { role: 'admin' }))
        .status,
      400,
    )
    const newStaff = await admin('/admin/staff', 'POST', {
      name: 'Staff two',
      email: 'staff2@canteen.test',
      password: 'TemporaryPass123!',
      role: 'admin',
    })
    assert.equal(newStaff.status, 201)
    assert.equal(newStaff.body.user.role, 'vendor')
    assert.equal(
      (
        await staff('/auth/login', 'POST', {
          email: 'staff2@canteen.test',
          password: 'TemporaryPass123!',
        })
      ).status,
      200,
    )
    const item = (await admin('/menu')).body.menu[0]
    assert.equal(
      (
        await admin('/vendor/menu/' + item.id, 'PUT', {
          name: 'Edited Samosa',
          category: 'Snacks',
          description: 'Test',
          price: 20,
          minutes: 7,
          emoji: '🥟',
        })
      ).status,
      200,
    )
    assert.equal((await admin('/menu')).body.menu[0].price, 20)
    assert.equal(
      (await student('/vendor/menu/' + item.id, 'PATCH', { available: false }))
        .status,
      403,
    )
    const order = (
      await student('/orders', 'POST', { items: [{ id: item.id, qty: 1 }] })
    ).body.order
    assert.equal(
      (
        await admin('/vendor/orders/' + order.id, 'PATCH', {
          status: 'preparing',
        })
      ).status,
      200,
    )
    assert.equal(
      (await admin('/vendor/orders/' + order.id, 'PATCH', { status: 'ready' }))
        .status,
      200,
    )
    const code = (await student('/orders')).body.orders[0].pickupCode
    assert.equal(
      (
        await admin('/vendor/orders/' + order.id, 'PATCH', {
          status: 'collected',
          code,
        })
      ).status,
      200,
    )
    assert.equal(
      (await admin('/admin/users/' + studentId, 'PATCH', { isActive: false }))
        .status,
      200,
    )
    assert.equal((await student('/auth/me')).status, 401)
    assert.equal(
      (
        await student('/auth/login', 'POST', {
          email: profile.email,
          password: 'NewPass123!',
        })
      ).status,
      401,
    )
    assert.equal(
      (
        await admin('/admin/users/' + studentId, 'PATCH', {
          isActive: true,
          role: 'vendor',
        })
      ).status,
      200,
    )
    assert.equal(
      (
        await student('/auth/login', 'POST', {
          email: profile.email,
          password: 'NewPass123!',
        })
      ).body.user.role,
      'vendor',
    )
    assert.equal((await student('/admin/users')).status, 403)
    assert.equal((await student('/orders')).status, 403)
  } finally {
    await new Promise((r) => server.close(r))
    runtime.db.close()
  }
})
