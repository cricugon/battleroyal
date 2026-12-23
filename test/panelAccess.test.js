import assert from 'node:assert/strict'
import { randomUUID, scryptSync } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { MongoClient, ObjectId } from 'mongodb'
import { io } from 'socket.io-client'
import { createService } from '../dist/service.mjs'
import { scryptOptions } from '../server/auth.js'

const uri = process.env.MONGO_TEST_URI
const local = /^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const options = { skip: !local && 'Requiere MONGO_TEST_URI local.', timeout: 30000 }
const password = randomUUID()
const list = '/panel/api/players'
const login = '/panel/api/login'
const logout = '/panel/api/logout'

async function setup(t, useEnv = true) {
  const previous = process.env.PANEL_PASSWORD
  if (useEnv) process.env.PANEL_PASSWORD = password
  else delete process.env.PANEL_PASSWORD
  t.after(() => {
    if (previous === undefined) delete process.env.PANEL_PASSWORD
    else process.env.PANEL_PASSWORD = previous
  })
  const database = 'panel_access_' + randomUUID().replaceAll('-', '')
  const service = await createService({ uri, database })
  t.after(async () => {
    await service.close()
    const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 6000 })
    try { await mongo.db(database).dropDatabase() } finally { await mongo.close() }
  })
  service.server.listen(0, '127.0.0.1')
  await once(service.server, 'listening')
  const url = 'http://127.0.0.1:' + service.server.address().port
  const get = (path, cookie = '') => fetch(url + path, { headers: { cookie } })
  const post = (path, body, cookie = '', origin = url) => fetch(url + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', cookie, origin },
    body: JSON.stringify(body)
  })
  return { url, get, post, db: service.db, users: service.db.collection('users') }
}

const cookieOf = response => response.headers.get('set-cookie').split(';')[0]

test('Panel · acceso independiente del juego, datos privados y cierre de sesión efectivo', options, async t => {
  const { get, post, users } = await setup(t)
  const name = 'JugadorPrivado'
  const registration = await post('/api/register', { name, password: randomUUID() })
  assert.equal(registration.status, 201)
  const game = cookieOf(registration)
  const { user: { id } } = await registration.json()
  const detail = list + '/' + id
  const token = randomUUID()
  await users.updateOne({ _id: new ObjectId(id) }, {
    $set: { housingReservation: { flat: 'bajo A', at: Date.now(), mode: 'public', token } }
  })
  const { key, salt } = await users.findOne({ _id: new ObjectId(id) })
  const page = await get('/panel', game)
  assert.equal(page.status, 200)
  const html = await page.text()
  assert.ok(!html.includes(name) && !html.includes(password))
  for (const path of [list, detail]) {
    for (const cookie of ['', game]) {
      const denied = await get(path, cookie)
      assert.equal(denied.status, 401)
      assert.ok(!(await denied.text()).includes(name))
    }
  }
  const foreign = 'https://otro.example'
  assert.equal((await post(login, { password }, '', foreign)).status, 403)
  const wrong = await post(login, { password: randomUUID() })
  assert.equal(wrong.status, 401)
  const session = await post(login, { password }, game)
  assert.equal(session.status, 200)
  const header = session.headers.get('set-cookie')
  assert.match(header, /^rr_stats=/)
  assert.match(header, /; HttpOnly/i)
  assert.match(header, /; SameSite=Strict/i)
  assert.match(header, /; Path=\/panel(?:;|$)/i)
  assert.ok(!header.includes(password))
  const panel = cookieOf(session)
  assert.equal((await (await get('/api/me', panel)).json()).user, null)
  assert.equal((await post(logout, {}, panel, foreign)).status, 403)
  for (const path of [list, detail]) {
    const response = await get(path, game + '; ' + panel)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('cache-control'), /no-store/i)
    const text = await response.text()
    for (const secret of [key, salt, token, password, panel.split('=')[1]]) {
      assert.ok(!text.includes(secret), 'El panel ha devuelto datos de acceso o recibos privados.')
    }
    const stats = JSON.parse(text)
    const player = path === list ? stats.players[0] : stats.player
    assert.equal(player.id, id)
    assert.equal(player.name, name)
  }
  const closed = await post(logout, {}, panel)
  assert.equal(closed.status, 200)
  assert.equal((await closed.json()).ok, true)
  for (const path of [list, detail]) assert.equal((await get(path, panel)).status, 401)
  assert.equal((await (await get('/api/me', game)).json()).user.id, id)
})

test('Panel · seis fallos limitan los intentos sin afectar al acceso al juego', options, async t => {
  const { post } = await setup(t)
  for (let i = 0; i < 6; i++) {
    assert.equal((await post(login, { password: randomUUID() })).status, 401)
  }
  const blocked = await post(login, { password })
  assert.equal(blocked.status, 429)
  assert.ok(Number(blocked.headers.get('retry-after')) > 0)
  assert.equal((await post('/api/register', { name: 'Jugador', password: randomUUID() })).status, 201)
})

test('Panel · sin configuración permanece cerrado y admite el verificador guardado en MongoDB', options, async t => {
  const { post, get, db } = await setup(t, false)
  assert.equal((await post(login, { password })).status, 503)
  assert.equal((await get(list)).status, 401)
  const salt = randomUUID()
  const key = scryptSync(password, salt, 32, scryptOptions).toString('hex')
  await db.collection('panelAccess').insertOne({ _id: 'statistics', salt, key })
  assert.equal((await post(login, { password: randomUUID() })).status, 401)
  const session = await post(login, { password })
  assert.equal(session.status, 200)
  const response = await get(list, cookieOf(session))
  assert.equal(response.status, 200)
  assert.deepEqual((await response.json()).players, [])
})

test('Última conexión · alta, inicio, vuelta con sesión y entrada a la partida', options, async t => {
  const { url, get, post, users } = await setup(t)
  const credentials = { name: 'Actividad', password: randomUUID() }
  const started = Date.now()
  const registration = await post('/api/register', credentials)
  assert.equal(registration.status, 201)
  const { user: { id } } = await registration.json()
  const filter = { _id: new ObjectId(id) }
  async function checkSeen() {
    const limit = Date.now() + 3000
    let value
    do {
      value = (await users.findOne(filter, { projection: { lastSeenAt: 1 } })).lastSeenAt
      if (value !== undefined) break
      await sleep(20)
    } while (Date.now() < limit)
    assert.ok(Number.isSafeInteger(value) && value >= started && value <= Date.now())
    await users.updateOne(filter, { $unset: { lastSeenAt: 1 } })
  }
  await checkSeen()
  const signedIn = await post('/api/login', credentials)
  assert.equal(signedIn.status, 200)
  await checkSeen()
  const cookie = cookieOf(signedIn)
  assert.equal((await (await get('/api/me', cookie)).json()).user.id, id)
  await checkSeen()
  const socket = io(url, {
    autoConnect: false, reconnection: false, auth: { mode: 'public' },
    transports: ['websocket'], extraHeaders: { Cookie: cookie }
  })
  try {
    const welcome = once(socket, 'welcome', { signal: AbortSignal.timeout(7500) })
    socket.connect()
    assert.equal((await welcome)[0].me.id, id)
    await checkSeen()
  } finally { socket.disconnect() }
})
