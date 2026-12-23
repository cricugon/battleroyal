import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import { MongoClient } from 'mongodb'
import { io } from 'socket.io-client'
import { createService } from '../dist/service.mjs'

const uri = process.env.MONGO_TEST_URI
const options = { skip: !uri && 'Define MONGO_TEST_URI para probar con una base temporal.', timeout: 45000 }

async function next(socket, event, accepts = () => true) {
  const signal = AbortSignal.timeout(7500)
  let value
  do { [value] = await once(socket, event, { signal }) } while (!accepts(value))
  return value
}

async function setup(t) {
  const database = 'robledo_takeover_' + randomUUID().replaceAll('-', '')
  const svc = await createService({ uri, database })
  const sockets = []
  t.after(async () => {
    for (const socket of sockets) socket.disconnect()
    await svc.close()
    const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 6000 })
    try { await mongo.db(database).dropDatabase() } finally { await mongo.close() }
  })
  svc.server.listen(0, '127.0.0.1')
  await once(svc.server, 'listening')
  const url = 'http://127.0.0.1:' + svc.server.address().port

  async function account(name, password = randomUUID(), path = 'register', cookie = '') {
    const res = await fetch(url + '/api/' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', cookie },
      body: JSON.stringify({ name, password })
    })
    assert.equal(res.status, path === 'register' ? 201 : 200)
    const { user } = await res.json()
    return { ...user, cookie: res.headers.get('set-cookie')?.split(';')[0] || cookie }
  }
  async function get(cookie, path = 'playing', status = 200) {
    const res = await fetch(url + '/api/' + path, { headers: { cookie } })
    assert.equal(res.status, status)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    return res.json()
  }
  async function join(cookie, auth, event = 'welcome') {
    const socket = io(url, {
      auth, autoConnect: false, reconnection: false, forceNew: true,
      transports: ['websocket'], extraHeaders: { Cookie: cookie }
    })
    sockets.push(socket)
    const ready = next(socket, event)
    socket.connect()
    return { socket, data: await ready }
  }
  async function transfer(old, cookie, auth, event) {
    const [reason, , result] = await Promise.all([
      next(old, 'end'), next(old, 'disconnect'), join(cookie, auth, event)
    ])
    assert.match(reason, /otro|otra/i)
    assert.equal(old.connected, false)
    return result
  }
  return { svc, account, get, join, transfer }
}

test('Cambiar de dispositivo exige confirmación y mantiene una sola partida pública', options, async t => {
  const { svc, account, get, join, transfer } = await setup(t)
  const password = randomUUID()
  const first = await account('Plaza', password)
  await get('', 'playing', 401)
  assert.equal((await get(first.cookie)).active, null)
  const { socket: old } = await join(first.cookie, { mode: 'public' })
  const p = svc.match.players.get(first.id)
  p.hp = 63
  p.bag.medkit = 1
  const [visit] = (await get(first.cookie, 'history')).matches

  // Otra pestaña abierta antes de iniciar sesión aún muestra el formulario.
  const tab = await account(first.name, password, 'login', first.cookie)
  assert.equal(tab.cookie, first.cookie)
  assert.equal((await get(tab.cookie)).active.sameSession, true)
  assert.equal(old.connected, true)

  // Cancelar se limita a descartar el aviso. La consulta y el inicio de
  // sesión en otro dispositivo deben dejar al primer jugador en control.
  const second = await account(first.name, password, 'login')
  const { active } = await get(second.cookie)
  assert.equal(active.mode, 'public')
  assert.equal(active.sameSession, false)
  assert.ok(active.ticket)
  for (const replace of [undefined, true, randomUUID()]) {
    const denial = await join(second.cookie, { mode: 'public', replace }, 'connect_error')
    assert.match(denial.data.message, /cuenta/i)
  }
  const anonymous = await join('', { mode: 'public', replace: active.ticket }, 'connect_error')
  assert.match(anonymous.data.message, /sesión/i)
  // Ni siquiera una confirmación válida debe cerrar el origen si el
  // servidor no puede admitir al jugador en la partida solicitada.
  await join(second.cookie, { mode: 'duel', duelId: randomUUID(), replace: active.ticket }, 'connect_error')
  assert.equal((await next(old, 'state')).me.hp, 63)
  assert.equal((await get(first.cookie, 'me')).user.id, first.id)

  const { socket, data } = await transfer(old, second.cookie, {
    mode: 'public', replace: active.ticket, touchDevice: true
  })
  assert.equal(svc.match.players.get(first.id), p)
  assert.equal(svc.match.online.length, 1)
  assert.equal(svc.match.roster().players[0].device, 'mobile')
  assert.equal(data.me.hp, 63)
  assert.equal(data.me.bag.medkit, 1)
  const history = await get(second.cookie, 'history')
  assert.deepEqual(history.matches.map(m => [m.id, m.status]), [[visit.id, 'active']])

  // Una pestaña que conservó el aviso previo no puede expulsar al nuevo jugador.
  const stale = await join(second.cookie, { mode: 'public', replace: active.ticket }, 'connect_error')
  assert.match(stale.data.message, /cuenta/i)
  const until = Date.now() + 3000
  while ((await get(first.cookie, 'me')).user && Date.now() < until) await sleep(25)
  assert.equal((await get(first.cookie, 'me')).user, null)
  assert.equal((await next(socket, 'state')).me.id, first.id)
})

test('Otra pestaña conserva la administración de la cola y el marcador del duelo hasta cambiar de modo', options, async t => {
  const { svc, account, get, join, transfer } = await setup(t)
  const admin = await account('Mayor')
  const rival = await account('Huertas')
  const { cookie } = admin
  const first = await join(cookie, { mode: 'duel' }, 'duel:queue')
  const firstReady = next(first.socket, 'duel:queue', q => q.players[0].ready)
  first.socket.emit('duel:ready')
  await firstReady
  const other = await join(rival.cookie, { mode: 'duel' }, 'duel:queue')
  const queued = (await get(cookie)).active
  assert.equal(queued.mode, 'queue')
  assert.equal(queued.sameSession, true)
  const tab = await transfer(first.socket, cookie, { mode: 'duel', replace: queued.ticket }, 'duel:queue')
  assert.deepEqual(tab.data.players.map(p => p.id), [admin.id, rival.id])
  assert.equal(tab.data.adminId, admin.id)
  assert.equal(tab.data.players[0].ready, false)
  assert.equal((await get(cookie, 'me')).user.id, admin.id)

  const ready = next(tab.socket, 'duel:queue', q => q.players.every(p => p.ready))
  tab.socket.emit('duel:ready')
  other.socket.emit('duel:ready')
  await ready
  const before = (await get(cookie)).active
  const welcome = next(tab.socket, 'welcome')
  tab.socket.emit('duel:start')
  const { duel, me } = await welcome
  const room = svc.duels.get(duel.id)
  const player = room.match.players.get(admin.id)
  const victim = room.match.players.get(rival.id)
  victim.shieldUntil = 0
  assert.ok(room.match.damage(victim, player, 'airstrike'))

  // Si el duelo empezó mientras se mostraba el aviso de la cola, ese
  // consentimiento ya no sirve para abandonar la partida que acaba de empezar.
  const stale = await join(cookie, { mode: 'public', replace: before.ticket }, 'connect_error')
  assert.match(stale.data.message, /cuenta/i)
  const { active } = await get(cookie)
  assert.equal(active.mode, 'duel')
  assert.equal(active.duelId, duel.id)
  const resumed = await transfer(tab.socket, cookie, {
    mode: 'duel', duelId: active.duelId, replace: active.ticket
  })
  assert.equal(resumed.data.me.team, me.team)
  assert.equal(resumed.data.me.kills, 1)
  assert.equal(resumed.data.duel[me.team], 1)
  assert.equal(resumed.data.duel.id, duel.id)
  assert.equal(room.match.players.get(admin.id), player)
  assert.equal(room.match.online.length, 2)

  const playing = (await get(cookie)).active
  const publicGame = await transfer(resumed.socket, cookie, { mode: 'public', replace: playing.ticket })
  assert.equal(publicGame.data.me.id, admin.id)
  assert.equal(room.match.players.has(admin.id), false)
  assert.equal(room.sockets.has(admin.id), false)
  assert.equal(other.socket.connected, true)
  const { matches } = await get(cookie, 'history?mode=duel')
  assert.deepEqual(matches.map(m => [m.status, m.kills]), [['abandoned', 1]])
  const current = (await get(cookie)).active
  assert.equal(current.mode, 'public')
  const queue = await transfer(publicGame.socket, cookie, { mode: 'duel', replace: current.ticket }, 'duel:queue')
  assert.deepEqual(queue.data.players.map(p => p.id), [admin.id])
  assert.equal(svc.match.players.has(admin.id), false)
  assert.equal((await get(cookie, 'history?mode=public')).matches[0].status, 'finished')
})

test('El menú recupera el duelo por cuenta tras salir, cerrar el navegador y superar los 25 segundos', options, async t => {
  const { svc, account, get, join } = await setup(t)
  const password = randomUUID()
  const a = await account('Olmo', password)
  const b = await account('Encina')
  const duelMode = { mode: 'duel' }
  const first = await join(a.cookie, duelMode, 'duel:queue')
  const second = await join(b.cookie, duelMode, 'duel:queue')
  const ready = next(first.socket, 'duel:queue', q => q.players.every(p => p.ready))
  first.socket.emit('duel:ready')
  second.socket.emit('duel:ready')
  await ready
  const start = next(first.socket, 'welcome')
  first.socket.emit('duel:start')
  const { duel, me } = await start
  const room = svc.duels.get(duel.id)
  const { match, endsAt } = room
  const p = match.players.get(a.id)
  const [visit] = (await get(a.cookie, 'history')).matches
  p.weapons[0] = { id: 'pistol', mag: 7 }
  p.kills = 3
  p.deaths = 2
  const leave = async socket => {
    const closed = next(socket, 'disconnect')
    socket.emit('leave')
    await closed
  }
  await leave(first.socket)
  const pistol = () => match.listLoot().filter(l => l.item === 'pistol' && l.mag === 7)
  assert.equal(pistol().length, 1)
  // Otra sesión de la misma cuenta no conoce el identificador de la sala.
  const { cookie } = await account(a.name, password, 'login')
  const saved = await get(cookie)
  assert.equal(saved.active, null)
  assert.equal(saved.duelId, duel.id)
  assert.ok(saved.remaining > 0 && saved.remaining <= duel.remaining)
  const resumed = await join(cookie, duelMode)
  assert.equal(resumed.data.duel.id, duel.id)
  assert.equal(resumed.data.duel[me.team], 3)
  assert.equal(resumed.data.me.team, me.team)
  assert.deepEqual(resumed.data.me.weapons, [null, null])
  assert.equal(match.players.get(a.id), p)
  assert.equal(room.members.length, 2)
  assert.equal(room.endsAt, endsAt)
  const history = () => get(cookie, 'history?mode=duel')
  assert.deepEqual((await history()).matches.map(m => [m.id, m.status]), [[visit.id, 'active']])

  const disconnected = next(second.socket, 'roster', s => s.players.length === 1)
  resumed.socket.disconnect()
  await disconnected
  p.leftAt = Date.now() - 30000
  await next(second.socket, 'state', () => !match.players.has(a.id))
  await leave(second.socket)
  await sleep(80) // Dejar que el servidor procese la sala vacía.
  assert.equal(svc.duels.get(duel.id), room)
  const again = await join(cookie, { ...duelMode, duelId: (await get(cookie)).duelId })
  assert.deepEqual([again.data.me.kills, again.data.me.deaths, again.data.me.team], [3, 2, me.team])
  assert.equal(again.data.players.length, 1)
  assert.equal(pistol().length, 1)
  const result = next(again.socket, 'duel:result')
  room.endsAt = Date.now() - 1
  assert.equal((await result).winner, me.team)
  assert.deepEqual((await history()).matches.map(m => [m.id, m.status, m.outcome]), [[visit.id, 'finished', 'win']])
  assert.equal((await get(cookie)).duelId, undefined)
  const queue = await join(cookie, duelMode, 'duel:queue')
  assert.equal(queue.data.adminId, a.id)
})
