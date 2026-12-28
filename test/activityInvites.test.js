import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { MongoClient, ObjectId } from 'mongodb'
import { io } from 'socket.io-client'
import { createService } from '../dist/service.mjs'
import { boardStandPoint } from '../shared/boardTable.js'

const uri = process.env.MONGO_TEST_URI
const local = /^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
// El arranque incluye todos los índices de una base vacía. Los mensajes
// de la partida mantienen sus propios plazos, mucho más cortos.
const integration = { skip: !local && 'Requiere MONGO_TEST_URI local.', timeout: 90000 }

function next(socket, event, matches = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, receive)
      reject(new Error('No llegó ' + event + ' a ' + socket.id))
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

function invitation(socket, kind) {
  return next(socket, 'activity:notices', list => list.some(n => n.kind === kind))
    .then(list => list.find(n => n.kind === kind))
}
const accept = (socket, id) => socket.timeout(4000).emitWithAck('activity:join', id)

async function setup(t) {
  const database = 'robledo_invites_' + randomUUID().replaceAll('-', '')
  const svc = await createService({ uri, database })
  const sockets = [], leaks = []
  t.after(async () => {
    for (const socket of sockets) socket.disconnect()
    await svc.close()
    const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 6000 })
    try { await mongo.db(database).dropDatabase() } finally { await mongo.close() }
  })
  svc.server.listen(0, '127.0.0.1')
  await once(svc.server, 'listening')
  const url = 'http://127.0.0.1:' + svc.server.address().port
  const users = svc.db.collection('users')
  async function register(name, fields) {
    const response = await fetch(url + '/api/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password: randomUUID() })
    })
    assert.equal(response.status, 201)
    const { user } = await response.json()
    if (fields) await users.updateOne({ _id: new ObjectId(user.id) }, { $set: fields })
    return { ...user, cookie: response.headers.get('set-cookie').split(';')[0] }
  }
  async function connect(user, auth = {}, event = auth.mode ? auth.mode + ':queue' : 'welcome') {
    const socket = io(url, {
      auth, autoConnect: false, reconnection: false, forceNew: true,
      transports: ['websocket'], extraHeaders: { Cookie: user.cookie }
    })
    sockets.push(socket)
    if (auth.mode) socket.on('activity:notices', list => leaks.push(list))
    const first = next(socket, event)
    socket.connect()
    return { socket, first: await first }
  }
  return { match: svc.match, users, register, connect, leaks }
}

for (const kind of ['duel', 'race']) {
  test('La invitación de ' + (kind === 'duel' ? 'duelo' : 'carrera') + ' reserva el puesto durante la recarga', integration, async t => {
    const { match, register, connect, leaks } = await setup(t)
    const kart = kind === 'race' ? { 'missions.kart.runs': 1 } : undefined
    const [host, guest, late, outside] = await Promise.all([
      register('Primero', kart), register('Segundo', kart), register('Tercero', kart), register('Plaza')
    ])
    const { socket: visitor } = await connect(guest)
    const { socket: spectator } = await connect(outside)
    await match.publicCoins.flush()
    const invitations = Promise.all([invitation(visitor, kind), invitation(spectator, kind)])
    const { socket: admin } = await connect(host, { mode: kind })
    const [notice, other] = await invitations
    assert.ok(notice.id)
    assert.equal(notice.host, host.name)
    assert.equal(notice.count, 1)
    assert.ok(notice.max >= 3)
    assert.ok(notice.remaining > 0)
    assert.equal(notice.eligible, true)
    assert.equal(other.id, notice.id)
    if (kind === 'race') {
      assert.equal(other.eligible, false)
      assert.ok(other.reason)
      assert.ok((await accept(spectator, notice.id)).error)
      assert.equal((await next(spectator, 'state')).me.id, outside.id)
    }
    const event = kind + ':queue'
    const reserved = next(admin, event, q => q.players.length === 2)
    const result = await accept(visitor, notice.id)
    assert.equal(result.kind, kind)
    assert.ok(result.ticket)
    assert.deepEqual((await reserved).players.map(p => p.id), [host.id, guest.id])
    assert.ok((await accept(visitor, notice.id)).error)
    // Llega un tercero entre el cierre de la web y la recuperación del puesto.
    visitor.disconnect()
    if (kind === 'race') {
      const waiting = next(admin, 'race:notice')
      admin.emit('race:start')
      assert.match(await waiting, /Espera/)
    }
    const third = await connect(late, { mode: kind })
    const ids = [host.id, guest.id, late.id]
    assert.deepEqual(third.first.players.map(p => p.id), ids)
    const auth = { mode: kind, replace: result.ticket, activity: true }
    const resumed = await connect(guest, auth)
    assert.deepEqual(resumed.first.players.map(p => p.id), ids)
    assert.equal(resumed.first.myId, guest.id)
    assert.equal(resumed.first.adminId ?? resumed.first.admin, host.id)
    await connect(guest, auth, 'connect_error')
    assert.ok(resumed.socket.connected)
    const group = [admin, resumed.socket, third.socket]
    const closed = next(spectator, 'activity:notices', list => !list.some(n => n.id === notice.id))
    if (kind === 'duel') {
      const ready = next(admin, event, q => q.players.length === 3 && q.players.every(p => p.ready))
      for (const socket of group) socket.emit('duel:ready')
      await ready
      const started = Promise.all(group.map(socket => next(socket, 'welcome')))
      admin.emit('duel:start')
      const welcomes = await started
      assert.ok(welcomes[0].duel.id)
      assert.ok(welcomes.every(w => w.duel.id === welcomes[0].duel.id))
    } else {
      const prepared = Promise.all(group.map(socket => next(socket, 'race:prepare')))
      admin.emit('race:start')
      await prepared
    }
    await closed
    assert.ok((await accept(spectator, notice.id)).error)
    assert.deepEqual(leaks, [])
  })
}

test('Brisca y dominó respetan el acceso al bar, la apuesta y el cambio de mesa', integration, async t => {
  const { match, users, register, connect } = await setup(t)
  const unlocked = { 'missions.wine.runs': 1, coins: 50 }
  const [host, guest, outside] = await Promise.all([
    register('Anfitrion', unlocked), register('Invitada', unlocked), register('SinPase', { coins: 50 })
  ])
  const { socket: admin } = await connect(host)
  const { socket: visitor } = await connect(guest)
  const { socket: spectator } = await connect(outside)
  await match.publicCoins.flush()
  const balance = async () => (await users.findOne({ _id: new ObjectId(guest.id) })).coins
  const before = await balance()
  async function takeSeat({ kind, id, stake }) {
    assert.deepEqual(await accept(visitor, id), { kind })
    const { me } = await next(visitor, 'state', s => s.me.board?.queue.length === 2)
    assert.equal(me.board.game, kind)
    assert.equal(me.board.stake, stake)
    assert.deepEqual(me.board.queue, [0, me.boardSeat])
    assert.equal(me.board.phase, 'lobby')
    assert.equal(await balance(), before)
  }
  const self = []
  admin.on('activity:notices', list => self.push(...list))
  const blocked = invitation(spectator, 'brisca')
  const first = invitation(visitor, 'brisca')
  Object.assign(match.players.get(host.id), boardStandPoint())
  admin.emit('action', { type: 'boardSit', seat: 0 })
  admin.emit('action', { type: 'boardJoin', game: 'brisca', stake: 5 })
  const brisca = await first
  assert.equal(brisca.stake, 5)
  assert.equal(brisca.eligible, true)
  assert.equal((await blocked).eligible, false)
  assert.ok((await accept(spectator, brisca.id)).error)
  assert.equal(match.players.get(outside.id).boardSeat, undefined)
  await takeSeat(brisca)
  visitor.emit('action', { type: 'boardStand' })
  admin.emit('action', { type: 'boardLeave' })
  await next(admin, 'state', s => s.me.board?.queue.length === 0)
  const changed = invitation(visitor, 'domino')
  admin.emit('action', { type: 'boardJoin', game: 'domino', stake: 10 })
  const domino = await changed
  assert.notEqual(domino.id, brisca.id)
  assert.equal(domino.stake, 10)
  assert.ok((await accept(visitor, brisca.id)).error)
  assert.equal(match.players.get(guest.id).boardSeat, undefined)
  await takeSeat(domino)
  assert.deepEqual(self, [])
})
