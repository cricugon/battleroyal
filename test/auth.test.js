import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'
import express from 'express'
import { MongoClient } from 'mongodb'
import { setupAuth } from '../server/auth.js'

const uri = process.env.MONGO_TEST_URI

test('La API rechaza peticiones no válidas antes de consultar usuarios', async t => {
  const app = express()
  await setupAuth(app, { collection: () => ({ createIndex() {} }) })
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const api = 'http://127.0.0.1:' + server.address().port + '/api/'
  const guest = await fetch(api + 'me', { headers: { cookie: 'robledo_sid=falso' } })
  assert.deepEqual(await guest.json(), { user: null })
  assert.equal((await fetch(api + 'mission-notice', { method: 'POST' })).status, 401)
  assert.equal((await fetch(api + 'mission-guide-notice', { method: 'POST' })).status, 401)
  assert.equal((await fetch(api + 'update-notice', { method: 'POST' })).status, 401)
  assert.equal((await fetch(api + 'rent-notice', { method: 'POST' })).status, 401)
  for (const [body, status] of [
    ['{"name":', 400],
    [JSON.stringify({ name: 'a'.repeat(5000) }), 413],
    [JSON.stringify({ name: 'Perfil_12', password: ' '.repeat(10) }), 400],
    [JSON.stringify({ name: { $ne: null }, password: 'clave-inválida' }), 400]
  ]) {
    const response = await fetch(api + 'register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body
    })
    assert.equal(response.status, status)
    assert.equal(typeof (await response.json()).error, 'string')
  }
})

test('Usuarios, sesiones y estadísticas de MongoDB', {
  skip: !uri && 'Define MONGO_TEST_URI para probar con una base temporal.'
}, async t => {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 6000 })
  await client.connect()
  const db = client.db('robledo_test_' + randomUUID().replaceAll('-', ''))
  const app = express()
  let server
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve))
    try { await db.dropDatabase() } finally { await client.close() }
  })
  const auth = await setupAuth(app, db)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port + '/api/'
  const credentials = { name: 'Piloto_Ñ-19', password: 'ensayo-' + randomUUID() }
  const request = async (path, body = undefined, cookie = '') => {
    const res = await fetch(base + path, {
      method: path === 'me' ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', cookie },
      body: JSON.stringify(body)
    })
    assert.equal(res.headers.get('cache-control'), 'no-store')
    const json = await res.json()
    const header = res.headers.get('set-cookie') || ''
    return { status: res.status, header, cookie: header.split(';')[0], json, retry: res.headers.get('retry-after') }
  }
  const req = cookie => ({ headers: { cookie } })

  assert.deepEqual((await request('me')).json, { user: null })
  for (const body of [
    { ...credentials, name: { $ne: null } },
    { ...credentials, name: 'xx' },
    { ...credentials, name: '<script>' },
    { ...credentials, password: 'corta' },
    { ...credentials, password: 'a'.repeat(129) },
    { ...credentials, password: { $ne: null } }
  ]) {
    assert.equal((await request('register', body)).status, 400)
  }
  const first = await request('register', credentials)
  assert.equal(first.status, 201)
  const user = first.json.user
  assert.match(user.id, /^[a-f0-9]{24}$/)
  assert.deepEqual(user, { id: user.id, name: credentials.name, kills: 0, deaths: 0, xp: 0, level: 1 })
  assert.match(first.header, /HttpOnly/i)
  assert.match(first.header, /SameSite=Lax/i)
  assert.match(first.header, /Max-Age=604800/i)
  assert.deepEqual(await auth.identify(req('other=y; ' + first.cookie + '; next=z')), user)
  assert.equal(await auth.identify(req('x' + first.cookie)), null)
  assert.equal(await auth.identify(req(first.cookie + 'x')), null)
  const token = first.cookie.split('=')[1]
  const stored = await db.collection('users').findOne({})
  const session = await db.collection('sessions').findOne({})
  assert(!JSON.stringify(stored).includes(credentials.password))
  assert(!JSON.stringify(session).includes(token))
  assert.equal(session._id, auth.sessionKey(req(first.cookie)))
  const indexes = await db.collection('sessions').indexes()
  assert(indexes.some(i => i.key.expiresAt === 1 && i.expireAfterSeconds === 0))

  const lower = { ...credentials, name: credentials.name.toLowerCase() }
  assert.equal((await request('register', lower)).status, 409)
  const wrong = await request('login', { ...credentials, password: 'clave-errónea' })
  assert.equal(wrong.status, 401)
  assert.deepEqual((await request('login', { ...credentials, name: 'Desconocido-31' })).json, wrong.json)
  await Promise.all([auth.record(user.id, 1, 0), auth.record(user.id, 1, 1)])
  await assert.rejects(() => auth.record(user.id, -1, 0))
  const updated = { ...user, kills: 2, deaths: 1 }
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, updated)

  const avatar = { body: 1, hair: 11, hairColor: 7, skin: 7, outfit: 7, glasses: 3 }
  assert.equal((await request('avatar', avatar)).status, 401)
  assert.equal((await request('register', { ...credentials, avatar: { ...avatar, hair: 12 } })).status, 400)
  const peer = await request('register', { ...credentials, name: 'Piloto_2', avatar: { ...avatar, outfit: 3 } })
  assert.deepEqual(peer.json.user.avatar, { ...avatar, outfit: 3 })
  const saved = await request('avatar', avatar, first.cookie)
  assert.equal(saved.status, 200)
  updated.avatar = avatar
  assert.deepEqual(saved.json.user, updated)
  for (const invalid of [{ ...avatar, id: peer.json.user.id }, { ...avatar, kills: 99 }, { ...avatar, outfit: -1 }]) {
    assert.equal((await request('avatar', invalid, first.cookie)).status, 400)
  }
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, updated)
  assert.deepEqual((await request('me', undefined, peer.cookie)).json.user, peer.json.user)

  // El aviso es privado, persiste entre sesiones y dos pestañas pueden cerrarlo a la vez.
  const seen = { ...updated, missionNoticeSeen: true }
  assert.equal((await request('mission-notice', { userId: peer.json.user.id }, first.cookie)).status, 409)
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, updated)
  const notices = await Promise.all([request('mission-notice', { userId: updated.id }, first.cookie),
    request('mission-notice', { userId: updated.id, coins: 100 }, first.cookie)])
  for (const notice of notices) {
    assert.equal(notice.status, 200)
    assert.deepEqual(notice.json, { ok: true })
  }
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, seen)
  assert.deepEqual((await request('me', undefined, peer.cookie)).json.user, peer.json.user)
  assert.equal((await auth.identify(req(first.cookie), { forMatch: true })).missionNoticeSeen, undefined)
  // Quien ya leyó el aviso de monedas recibe igualmente el de la guía.
  assert.equal((await request('mission-guide-notice', { userId: peer.json.user.id }, first.cookie)).status, 409)
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, seen)
  assert.equal((await request('mission-guide-notice', { userId: updated.id }, first.cookie)).status, 200)
  seen.missionGuideSeen = true
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, seen)
  assert.deepEqual((await request('me', undefined, peer.cookie)).json.user, peer.json.user)
  assert.equal((await auth.identify(req(first.cookie), { forMatch: true })).missionGuideSeen, undefined)
  assert.equal((await request('update-notice', { userId: peer.json.user.id }, first.cookie)).status, 409)
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, seen)
  assert.equal((await request('update-notice', { userId: updated.id, field: 'coins' }, first.cookie)).status, 200)
  seen.updateNoticeSeen = true
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, seen)
  assert.deepEqual((await request('me', undefined, peer.cookie)).json.user, peer.json.user)
  assert.equal((await auth.identify(req(first.cookie), { forMatch: true })).updateNoticeSeen, undefined)
  assert.equal((await request('rent-notice', { userId: peer.json.user.id }, first.cookie)).status, 409)
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, seen)
  assert.equal((await request('rent-notice', { userId: updated.id }, first.cookie)).status, 200)
  seen.rentNoticeSeen = true
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, seen)
  assert.deepEqual((await request('me', undefined, peer.cookie)).json.user, peer.json.user)
  assert.equal((await auth.identify(req(first.cookie), { forMatch: true })).rentNoticeSeen, undefined)
  assert.equal((await request('sales-intro', { userId: peer.json.user.id }, first.cookie)).status, 409)
  assert.equal((await request('sales-intro', { userId: updated.id }, first.cookie)).status, 200)
  seen.salesIntroSeen = true
  assert.deepEqual((await request('me', undefined, first.cookie)).json.user, seen)
  assert.deepEqual((await request('me', undefined, peer.cookie)).json.user, peer.json.user)
  assert.equal((await auth.identify(req(first.cookie), { forMatch: true })).salesIntroSeen, undefined)

  const revoked = []
  auth.events.on('revoke', id => revoked.push(id))
  const second = await request('login', lower, first.cookie)
  assert.equal(second.status, 200)
  assert.deepEqual(second.json.user, seen)
  assert.notEqual(first.cookie, second.cookie)
  assert.deepEqual(revoked, [session._id])
  assert.equal(await auth.identify(req(first.cookie)), null)
  assert.equal((await request('avatar', avatar, first.cookie)).status, 401)
  assert.equal((await request('mission-notice', {}, first.cookie)).status, 401)

  const other = await request('login', credentials)
  const logout = await request('logout', {}, second.cookie)
  assert.deepEqual(logout.json, { user: null })
  assert.equal(await auth.identify(req(second.cookie)), null)
  assert.equal(revoked[1], auth.sessionKey(req(second.cookie)))
  assert.deepEqual(await auth.identify(req(other.cookie)), updated)
  await db.collection('sessions').updateOne({ _id: auth.sessionKey(req(other.cookie)) }, {
    $set: { expiresAt: new Date(0) }
  })
  assert.equal(await auth.identify(req(other.cookie)), null)
  assert.equal((await request('avatar', avatar, other.cookie)).status, 401)

  let throttled
  for (let i = 0; i < 10; i++) {
    throttled = await request('login', { ...credentials, password: 'clave-errónea' })
    if (throttled.status === 429) break
  }
  assert.equal(throttled.status, 429)
  assert(Number(throttled.retry) > 0)
})
