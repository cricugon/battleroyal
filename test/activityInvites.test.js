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
const targets = socket => socket.timeout(5000).emitWithAck('activity:targets')
const invite = (socket, id, to) => socket.timeout(5000).emitWithAck('activity:invite', { id, to })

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
  return { url, match: svc.match, users, register, connect, leaks }
}

// Mantener en marcha el bucle de la sala y los temporizadores de Socket.IO
// mientras se adelanta la caducidad de los avisos.
function noticeClock(t) {
  const now = Date.now
  let offset = 0
  t.mock.method(Date, 'now', () => now() + offset)
  return ms => { offset += ms }
}

async function openTable({ match, connect }, kind, users) {
  const sockets = []
  for (const [seat, user] of users.entries()) {
    const { socket } = await connect(user)
    await match.publicCoins.flush()
    Object.assign(match.players.get(user.id), boardStandPoint())
    const seated = next(socket, 'state', s => s.me.boardSeat === seat)
    socket.emit('action', { type: 'boardSit', seat })
    await seated
    sockets.push(socket)
  }
  // La tercera persona se queda mirando desde la silla, sin apuntarse.
  for (const [seat, socket] of sockets.slice(0, 2).entries()) {
    const joined = next(socket, 'state', s => s.me.board?.queue.includes(seat))
    socket.emit('action', { type: 'boardJoin', game: kind, stake: 5 })
    await joined
  }
  return sockets
}

for (const kind of ['duel', 'race', 'brisca', 'domino']) {
  test('Invitación manual de ' + kind + ' · puede enviar cada miembro y solo llega una por cuenta', integration, async t => {
    const service = await setup(t)
    const { connect, match, register, leaks } = service
    const table = kind === 'brisca' || kind === 'domino'
    const fields = { 'missions.wine.runs': 1, 'missions.kart.runs': 1, coins: 50 }
    const names = ['Anfitrion', 'Socio', 'Invitada', 'Vecina', 'Piloto']
    if (table) names.push('EnSilla')
    const [host, member, guest, other, pilot, seated] = await Promise.all(names.map(n => register(n, fields)))
    const mode = kind === 'duel' ? 'race' : 'duel'
    const { socket: remote } = await connect(pilot, { mode })
    const { socket: visitor } = await connect(guest)
    const { socket: neighbor } = await connect(other)
    await match.publicCoins.flush()
    const personal = [], publicPersonal = [], lists = []
    remote.on('activity:personal', n => personal.push(n))
    for (const socket of [visitor, neighbor]) {
      socket.on('activity:personal', n => publicPersonal.push(n))
      socket.on('activity:notices', list => lists.push({ socket, list }))
    }
    const initial = next(visitor, 'activity:notices', list => list.some(n => n.kind === kind && n.count === 2))
    const group = table ? await openTable(service, kind, [host, member, seated]) : [
      (await connect(host, { mode: kind })).socket,
      (await connect(member, { mode: kind })).socket
    ]
    const [admin, partner, observer] = group
    const notice = (await initial).find(n => n.kind === kind)
    const { id, max, stake } = notice
    assert.equal(notice.host, host.name)
    assert.equal(notice.inviter, undefined)
    assert.equal(stake, table ? 5 : 0)
    const advance = noticeClock(t)
    function checkTargets(result, invited = []) {
      assert.equal(result.error, undefined)
      assert.equal(result.kind, kind)
      assert.equal(result.id, id)
      assert.equal(result.full, false)
      const byId = (a, b) => a.id.localeCompare(b.id)
      assert.deepEqual(result.players.sort(byId), [guest, other, pilot].map(user => ({
        id: user.id, name: user.name, invited: invited.includes(user),
        mode: user !== pilot ? 'Todos contra todos' : mode === 'race' ? 'Cola de karts' : 'Cola de duelo'
      })).sort(byId))
    }
    checkTargets(await targets(admin))
    checkTargets(await targets(partner))
    assert.ok((await targets(visitor)).error)
    assert.ok((await invite(visitor, id, pilot.id)).error)
    assert.ok((await invite(remote, id, guest.id)).error)
    assert.ok((await accept(remote, id)).error)
    assert.ok((await invite(admin, randomUUID(), guest.id)).error)
    assert.ok((await invite(admin, id, host.id)).error)
    assert.ok((await invite(partner, id, host.id)).error)
    assert.ok((await invite(partner, id, new ObjectId().toHexString())).error)
    assert.ok((await invite(admin, id, [guest.id])).error)
    if (table) {
      assert.ok((await targets(observer)).error)
      assert.ok((await invite(observer, id, guest.id)).error)
      assert.ok((await invite(partner, id, seated.id)).error)
    }
    advance(2000)
    checkTargets(await targets(admin))
    assert.deepEqual(personal, [])
    // Alternar quién invita en bloque para distinguir organizador y remitente
    // tanto en el aviso de la sala pública como en el de otra cola.
    const [[sender, author], [broadcaster, broadcastAuthor]] = kind === 'race' || kind === 'domino'
      ? [[admin, host], [partner, member]] : [[partner, member], [admin, host]]
    const addressed = (socket, name) => next(socket, 'activity:notices',
      list => list.some(n => n.id === id && n.inviter === name)).then(list => list.find(n => n.id === id))
    const direct = addressed(visitor, author.name)
    const one = await invite(sender, id, guest.id)
    assert.equal(one.sent, 1)
    checkTargets(one, [guest])
    const first = await direct
    assert.equal(first.host, host.name)
    assert.ok(first.remaining > 0 && first.remaining <= notice.remaining - 2000)
    assert.equal((await invite(broadcaster, id, guest.id)).sent, 0)
    checkTargets(await targets(broadcaster), [guest])
    const broadcast = addressed(neighbor, broadcastAuthor.name)
    const outside = next(remote, 'activity:personal', n => n.id === id)
    const all = await invite(broadcaster, id, '*')
    assert.equal(all.sent, 2)
    checkTargets(all, [guest, other, pilot])
    assert.equal((await broadcast).inviter, broadcastAuthor.name)
    const { remaining, eligible, ...message } = await outside
    assert.ok(remaining > 0)
    assert.equal(eligible, !table)
    assert.deepEqual(message, { id, kind, host: host.name, inviter: broadcastAuthor.name, stake, count: 2, max })
    assert.equal((await invite(sender, id, '*')).sent, 0)
    assert.equal((await invite(sender, id, pilot.id)).sent, 0)
    await remote.timeout(5000).emitWithAck('clock')
    assert.equal(personal.length, 1)
    const closed = next(neighbor, 'activity:notices', list => !list.some(n => n.id === id))
    if (table) {
      assert.ok((await accept(remote, id)).error)
      assert.deepEqual(await accept(visitor, id), { kind })
      await closed
      assert.equal((await targets(admin)).full, true)
      assert.ok((await invite(partner, id, other.id)).error)
      const empty = next(admin, 'state', s => s.me.board?.queue.length === 0)
      for (const socket of [partner, admin, visitor]) socket.emit('action', { type: 'boardLeave' })
      await empty
    } else {
      // Se cambia desde la cola contraria con el mismo mecanismo de reserva
      // que al salir de Todos contra todos. La plaza anterior queda libre.
      const previous = await targets(remote)
      const switched = next(neighbor, 'activity:notices', list =>
        !list.some(n => n.id === previous.id) && list.some(n => n.id === id && n.count === 3))
      const result = await accept(remote, id)
      assert.equal(result.kind, kind)
      assert.ok(result.ticket)
      assert.ok((await accept(remote, id)).error)
      const resumed = await connect(pilot, { mode: kind, replace: result.ticket, activity: true })
      assert.deepEqual(resumed.first.players.map(p => p.id), [host.id, member.id, pilot.id])
      await switched
      assert.ok((await invite(resumed.socket, previous.id, other.id)).error)
      group.push(resumed.socket)
      if (kind === 'duel') {
        const ready = next(admin, 'duel:queue', q => q.players.length === 3 && q.players.every(p => p.ready))
        for (const socket of group) socket.emit('duel:ready')
        await ready
      }
      admin.emit(kind + ':start')
      await closed
    }
    assert.ok((await targets(partner)).error)
    assert.ok((await invite(admin, id, '*')).error)
    assert.deepEqual(publicPersonal, [])
    assert.deepEqual(leaks, [])
    for (const { socket, list } of lists) {
      const current = list.filter(n => n.id === id)
      assert.ok(current.length <= 1)
      if (current[0]?.inviter) assert.equal(current[0].inviter, socket === visitor ? author.name : broadcastAuthor.name)
    }
  })
}

test('El aviso automático caducado admite una invitación personal y no se puede volver a enviar', integration, async t => {
  const { connect, register } = await setup(t)
  const [host, guest] = await Promise.all([register('Organiza'), register('Espera')])
  const { socket: visitor } = await connect(guest)
  const initial = invitation(visitor, 'duel')
  const { socket: admin } = await connect(host, { mode: 'duel' })
  const { id, remaining } = await initial
  const advance = noticeClock(t)
  const hidden = next(visitor, 'activity:notices', list => !list.some(n => n.id === id))
  advance(remaining + 500)
  await hidden
  assert.ok((await accept(visitor, id)).error)
  const renewed = invitation(visitor, 'duel')
  assert.equal((await invite(admin, id, guest.id)).sent, 1)
  const again = await renewed
  assert.equal(again.id, id)
  assert.equal(again.inviter, host.name)
  assert.ok(again.remaining > 0)
  const dismissed = next(visitor, 'activity:notices', list => !list.some(n => n.id === id))
  visitor.emit('activity:dismiss', id)
  await dismissed
  assert.equal((await invite(admin, id, guest.id)).sent, 0)
  assert.ok((await accept(visitor, id)).error)
})

for (const kind of ['duel', 'race']) {
  test('La invitación de ' + (kind === 'duel' ? 'duelo' : 'carrera') + ' reserva el puesto durante la recarga', integration, async t => {
    const { url, match, register, connect, leaks } = await setup(t)
    const kart = kind === 'race' ? { 'missions.kart.runs': 1 } : undefined
    const [host, guest, late, outside] = await Promise.all([
      register('Primero', kart), register('Segundo', kart), register('Tercero', kart), register('Plaza')
    ])
    const { socket: visitor } = await connect(guest)
    const { socket: spectator } = await connect(outside)
    await match.publicCoins.flush()
    const queueMode = kind === 'duel' ? 'Cola de duelo' : 'Cola de karts'
    const gameMode = kind === 'duel' ? 'Duelo por equipos' : 'Carrera de karts'
    async function checkOnline({ players }, ids, mode) {
      assert.deepEqual(players.map(p => [p.id, p.mode]).sort(), [
        [outside.id, 'Todos contra todos'], ...ids.map(id => [id, mode])
      ].sort())
      // Estos usuarios no tienen avatar. Ningún modo debe añadir datos privados.
      const fields = Object.keys(players.find(p => p.id === outside.id)).sort()
      for (const p of players) assert.deepEqual(Object.keys(p).sort(), fields)
      const [status, roster] = await Promise.all([
        fetch(url + '/api/status'),
        fetch(url + '/api/players', { headers: { Cookie: outside.cookie } })
      ])
      assert.equal((await status.json()).players, players.length)
      assert.deepEqual((await roster.json()).players, players)
    }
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
    const switched = next(spectator, 'roster', s => s.players.some(p => p.id === guest.id && p.mode === queueMode))
    const result = await accept(visitor, notice.id)
    assert.equal(result.kind, kind)
    assert.ok(result.ticket)
    assert.deepEqual((await reserved).players.map(p => p.id), [host.id, guest.id])
    await checkOnline(await switched, [host.id, guest.id], queueMode)
    assert.ok((await accept(visitor, notice.id)).error)
    // Llega un tercero entre el cierre de la web y la recuperación del puesto.
    const reloading = next(spectator, 'roster', s => !s.players.some(p => p.id === guest.id))
    visitor.disconnect()
    // El puesto reservado sigue en la cola, pero sin conexión no cuenta como jugador.
    await checkOnline(await reloading, [host.id], queueMode)
    if (kind === 'race') {
      const waiting = next(admin, 'race:notice')
      admin.emit('race:start')
      assert.match(await waiting, /Espera/)
    }
    const third = await connect(late, { mode: kind })
    const ids = [host.id, guest.id, late.id]
    assert.deepEqual(third.first.players.map(p => p.id), ids)
    const auth = { mode: kind, replace: result.ticket, activity: true }
    const queued = next(spectator, 'roster', s => s.players.length === 4)
    const resumed = await connect(guest, auth)
    assert.deepEqual(resumed.first.players.map(p => p.id), ids)
    assert.equal(resumed.first.myId, guest.id)
    assert.equal(resumed.first.adminId ?? resumed.first.admin, host.id)
    await connect(guest, auth, 'connect_error')
    assert.ok(resumed.socket.connected)
    await checkOnline(await queued, ids, queueMode)
    const group = [admin, resumed.socket, third.socket]
    const closed = next(spectator, 'activity:notices', list => !list.some(n => n.id === notice.id))
    const playing = next(spectator, 'roster', s => s.players.some(p => p.mode === gameMode))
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
    // El modo cambia sin variar el total, ya desde la preparación del circuito.
    await checkOnline(await playing, ids, gameMode)
    assert.ok((await accept(spectator, notice.id)).error)
    const left = next(spectator, 'roster', s => !s.players.some(p => p.id === late.id))
    third.socket.disconnect()
    await checkOnline(await left, [host.id, guest.id], gameMode)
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
    const waiting = next(spectator, 'roster', s => s.players.filter(p =>
      p.mode === (kind === 'brisca' ? 'Cola de brisca' : 'Cola de dominó')).length === 2)
    assert.deepEqual(await accept(visitor, id), { kind })
    const { me } = await next(visitor, 'state', s => s.me.board?.queue.length === 2)
    assert.equal(me.board.game, kind)
    assert.equal(me.board.stake, stake)
    assert.deepEqual(me.board.queue, [0, me.boardSeat])
    assert.equal(me.board.phase, 'lobby')
    assert.equal(await balance(), before)
    const { players } = await waiting
    assert.equal(players.length, 3)
    assert.equal(players.find(p => p.id === outside.id).mode, 'Todos contra todos')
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
  const playing = next(spectator, 'roster', s => s.players.filter(p => p.mode === 'Dominó').length === 2)
  admin.emit('action', { type: 'boardStart' })
  assert.equal((await playing).players.length, 3)
  assert.deepEqual(self, [])
})

test('La lista cuenta una vez por cuenta incluso con Individual o Contrarreloj en otra pestaña', integration, async t => {
  const { url, register, connect } = await setup(t)
  const player = await register('Piloto', { 'missions.kart.runs': 1 })
  const spectator = await register('Vecina')
  const headers = { Cookie: player.cookie, 'Content-Type': 'application/json' }
  const post = (path, data) => fetch(url + '/api/' + path, { method: 'POST', headers, body: JSON.stringify(data) })
  const kart = async data => (await post('kart', data)).json()
  const id = randomUUID().replaceAll('-', '')
  const solo = async (seq, event) => {
    const result = await post('solo/activity', { id, userId: player.id, seq, event })
    assert.equal(result.status, 204)
  }
  async function check(mode) {
    const status = await (await fetch(url + '/api/status')).json()
    const { players } = await (await fetch(url + '/api/players', { headers: { Cookie: spectator.cookie } })).json()
    assert.equal(status.players, mode ? 1 : 0)
    assert.equal(players.length, status.players)
    if (!mode) return
    const [row] = players
    assert.equal(row.mode, mode)
    assert.equal(row.id, player.id)
    assert.ok(Number.isFinite(row.joinedAt))
    assert.match(row.memberSince, /^\d{4}-\d{2}$/)
    assert.ok(!('key' in row || 'session' in row || 'coins' in row))
  }
  await check()
  await solo(1, 'play')
  await check('Individual')
  await solo(3, 'pause')
  await solo(2, 'tick')
  await check()
  await solo(4, 'play')
  const first = await kart({ op: 'start' })
  const { session } = await kart({ op: 'start' })
  assert.ok(session && session !== first.session)
  await kart({ op: 'presence', session: first.session, seq: 1, active: false })
  await check('Contrarreloj')
  await kart({ op: 'presence', session, seq: 2, active: false })
  await kart({ op: 'presence', session, seq: 1, active: true })
  await check('Individual')
  const { socket } = await connect(player, { mode: 'race' })
  await solo(5, 'tick')
  await check('Cola de karts')
  await solo(6, 'finish')
  await check('Cola de karts')
  const disconnected = next(socket, 'disconnect')
  socket.emit('leave')
  await disconnected
  await check()
  await kart({ op: 'start' })
  await check('Contrarreloj')
  await post('logout', {})
  await check()
})
