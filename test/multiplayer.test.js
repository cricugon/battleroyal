import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import { MongoClient } from 'mongodb'
import { io } from 'socket.io-client'
import { createService } from '../dist/service.mjs'

const uri = process.env.MONGO_TEST_URI

// Los eventos de posición son volátiles. Esperamos a que el cliente reciba
// el estado relevante sin exigir que reciba cada paso del servidor.
function next(socket, event, matches = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, receive)
      reject(new Error('No llegó ' + event + ' por ' + socket.io.opts.transports[0]))
    }, 7500)
    function receive(value) {
      if (!matches(value)) return
      socket.off(event, receive)
      clearTimeout(timer)
      resolve(value)
    }
    socket.on(event, receive)
  })
}

test('Dos usuarios reales comparten partida por WebSocket y sondeo HTTP', {
  skip: !uri && 'Define MONGO_TEST_URI para probar con una base temporal.',
  timeout: 45000
}, async t => {
  const database = 'robledo_sockets_test_' + randomUUID().replaceAll('-', '')
  const svc = await createService({ uri, database })
  const sockets = []
  const verification = new MongoClient(uri, { serverSelectionTimeoutMS: 6000 })
  t.after(async () => {
    for (const socket of sockets) socket.disconnect()
    await svc.close()
    try { await verification.db(database).dropDatabase() } finally { await verification.close() }
  })
  await verification.connect()
  svc.server.listen(0, '127.0.0.1')
  await once(svc.server, 'listening')
  const url = 'http://127.0.0.1:' + svc.server.address().port

  async function api(endpoint, credentials, cookie = '') {
    const res = await fetch(url + '/api/' + endpoint, {
      method: credentials ? 'POST' : 'GET',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    })
    const body = await res.json()
    assert.ok(res.ok, endpoint + ': ' + (body.error || res.status))
    return { user: body.user, cookie: (res.headers.get('set-cookie') || '').split(';')[0] }
  }
  function client(cookie, transport) {
    const socket = io(url, {
      autoConnect: false, reconnection: false, forceNew: true,
      transports: [transport], extraHeaders: { Cookie: cookie }
    })
    sockets.push(socket)
    return socket
  }
  async function enter(socket, event = 'welcome') {
    const ready = next(socket, event)
    socket.connect()
    return ready
  }

  const credentials = { name: 'PilotoUno', password: randomUUID() }
  const one = await api('register', credentials)
  const two = await api('register', { name: 'PilotoDos', password: randomUUID() })
  const alternate = await api('login', credentials)
  assert.equal(alternate.user.id, one.user.id)
  assert.notEqual(alternate.cookie, one.cookie)
  const a = client(one.cookie, 'websocket')
  const b = client(two.cookie, 'polling')
  const welcome = await enter(a)
  assert.equal(welcome.me.id, one.user.id)
  assert.ok(Number.isFinite(welcome.serverTime) && Math.abs(Date.now()-welcome.serverTime)<5000)
  assert.ok(welcome.loot.length > 0)
  assert.ok(welcome.crowd.length > 0)
  const anonymous = await enter(client('', 'polling'), 'connect_error')
  assert.match(anonymous.message, /sesión/i)
  const duplicate = await enter(client(alternate.cookie, 'websocket'), 'connect_error')
  assert.match(duplicate.message, /cuenta/i)
  assert.equal(svc.match.online.length, 1)

  const bWelcome = await enter(b)
  assert.equal(bWelcome.me.id, two.user.id)
  assert.ok(bWelcome.serverTime >= welcome.serverTime && Math.abs(Date.now()-bWelcome.serverTime)<5000)
  assert.equal(bWelcome.players.length, 2)
  assert.equal(a.io.engine.transport.name, 'websocket')
  assert.equal(b.io.engine.transport.name, 'polling')
  const peer = (state, id) => state.players.find(p => p.id === id)
  const both = state => state.players.length === 2
  const [beforeA, beforeB] = await Promise.all([next(a, 'state', both), next(b, 'state', both)])
  assert.equal(peer(beforeB, one.user.id).name, one.user.name)
  assert.equal(peer(beforeA, two.user.id).name, two.user.name)
  assert.ok(!('bag' in peer(beforeB, one.user.id)))
  assert.ok(!('weapons' in peer(beforeA, two.user.id)))

  const movement = next(b, 'state', s => peer(s, one.user.id).z < beforeA.me.z - .05)
  a.emit('input', { right: 0, forward: 1, yaw: 0, pitch: 0 })
  await movement
  const stop = next(a, 'state', s => s.me.yaw === -.25)
  a.emit('input', { right: 0, forward: 0, yaw: -.25, pitch: 0 })
  await stop

  // Únicamente se preparan las posiciones iniciales y el botín del ensayo.
  // Las acciones y el resultado del combate viajan por los sockets reales.
  const { match } = svc
  const p = match.players.get(one.user.id)
  const q = match.players.get(two.user.id)
  const plaza = match.spawns[0]
  Object.assign(p, plaza, { vx: 0, vz: 0, shieldUntil: 0, tunnel: false })
  Object.assign(q, plaza, { z: plaza.z - 3.5, shieldUntil: 0, tunnel: false })
  await next(b, 'state', s => s.me.z === q.z && !s.me.shield)
  const pistol = welcome.loot.find(l => l.item === 'pistol' && Math.hypot(l.x - p.x, l.z - p.z) < 2.5)
  assert.ok(pistol)
  const lootNearB = items => items.some(l => l.item === 'sniper' && l.x === q.x && l.z === q.z)
  const additions = Promise.all([next(a, 'loot', lootNearB), next(b, 'loot', lootNearB)])
  match.addLoot(q, 'sniper', 1, 3)
  match.addLoot(q, 'medkit', 1)
  const [lootA, lootB] = await additions
  assert.deepEqual(lootA, lootB)
  const nearby = id => lootB.find(l => l.item === id && l.x === q.x && l.z === q.z)
  const sniper = nearby('sniper'), medkit = nearby('medkit')
  const collected = items => !items.some(l => [pistol.id, sniper.id, medkit.id].includes(l.id))
  const ready = Promise.all([
    next(a, 'loot', collected), next(b, 'loot', collected),
    next(a, 'state', s => s.me.weapon === 'pistol' && peer(s, q.id).weapon === 'sniper'),
    next(b, 'state', s => s.me.weapon === 'sniper' && s.me.bag.medkit === 1 && peer(s, p.id).weapon === 'pistol')
  ])
  a.emit('action', { type: 'pickup', id: pistol.id })
  b.emit('action', { type: 'pickup', id: sniper.id })
  b.emit('action', { type: 'pickup', id: medkit.id })
  const [, , armedA, armedB] = await ready
  const shooter = armedA.me, target = armedB.me
  const fallen = Promise.all([
    next(a, 'shot', event => event.id === p.id),
    next(b, 'shot', event => event.id === p.id),
    next(a, 'state', s => s.me.kills === 1 && peer(s, q.id).dead),
    next(b, 'state', s => s.me.dead),
    next(b, 'loot', items => items.some(l => l.item === 'sniper' && l.mag === 3 && l.id !== sniper.id))
  ])
  const dx = target.x - shooter.x, dz = target.z - shooter.z
  a.emit('action', {
    type: 'fire',
    yaw: Math.atan2(-dx, -dz),
    pitch: Math.atan2(target.y + 1.12 - shooter.y - 1.62, Math.hypot(dx, dz))
  })
  const [shotA, shotB, winner, loser, drops] = await fallen
  assert.deepEqual(shotA, shotB)
  assert.ok(shotA.hit && shotA.kill)
  assert.equal(winner.me.weapons[0].mag, pistol.mag - 1)
  assert.equal(loser.me.by, one.user.name)
  assert.equal(loser.me.deaths, 1)
  assert.equal(loser.me.hp, 0)
  assert.ok(loser.me.respawn > 0)
  assert.ok(drops.some(l => l.item === 'medkit' && Math.hypot(l.x - target.x, l.z - target.z) < 2))
  const empty = me => {
    assert.deepEqual(me.weapons, [null, null])
    assert.deepEqual(me.bag, {})
    assert.equal(me.weight, 0)
    assert.equal(me.armor, 0)
  }
  empty(loser.me)
  const respawn = next(b, 'state', s => !s.me.dead && s.me.life > target.life)
  q.respawnAt = Date.now() - 1
  const { me } = await respawn
  empty(me)
  assert.equal(me.hp, 100)
  assert.ok(me.shield > 0)

  // Se leen los incrementos mediante una segunda conexión a MongoDB.
  const users = verification.db(database).collection('users')
  const until = Date.now() + 5000
  const updated = () => users.countDocuments({ $or: [
    { name: one.user.name, kills: 1, deaths: 0 },
    { name: two.user.name, kills: 0, deaths: 1 }
  ] })
  while (await updated() !== 2 && Date.now() < until) {
    await sleep(30)
  }
  assert.equal(await updated(), 2)
  assert.equal((await api('me', undefined, one.cookie)).user.kills, 1)
  assert.equal((await api('me', undefined, two.cookie)).user.deaths, 1)
  const closed = next(b, 'disconnect')
  await api('logout', {}, two.cookie)
  await closed
  assert.equal(svc.match.online.length, 1)
  assert.equal(a.connected, true)
  assert.equal((await api('me', undefined, two.cookie)).user, null)
})
