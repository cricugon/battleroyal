import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'
import { MongoClient } from 'mongodb'
import { io } from 'socket.io-client'
import { createService } from '../dist/service.mjs'
import { MatchLog } from '../server/matchLog.js'
import { HUNT_DEER } from '../shared/huntTutorial.js'
import { RIVER_SPOTS } from '../shared/river.js'
import { free } from '../shared/crayfish.js'
import { birdRecord } from '../shared/captures.js'
import { lessonBird, rollBird } from '../shared/birdSpecies.js'

const uri = process.env.MONGO_TEST_URI
const options = { skip: !uri && 'Define MONGO_TEST_URI para probar con una base temporal.', timeout: 45000 }

test('El historial respeta el tiempo de desconexión y conserva los totales al recortar la cronología', () => {
  const rows = []
  const log = new MatchLog(row => rows.push(row))
  const p = { id: 'a', name: 'Alba', connected: true, joinedAt: 1000, kills: 0, deaths: 0 }
  log.join(p)
  log.checkpoint(30999)
  assert.equal(rows.length, 1)
  log.checkpoint(31000)
  assert.equal(rows.at(-1).durationMs, 30000)
  for (let i = 0; i < 105; i++) {
    p.kills++
    log.kill(p, { name: 'Sol' }, 'rifle', 32000 + 1000 * i)
  }
  p.connected = false
  p.leftAt = 140000
  log.leave(p, p.leftAt + 25000)
  const last = rows.at(-1)
  assert.equal(last.endedAt, p.leftAt)
  assert.equal(last.id, rows[0].id)
  assert.equal(rows[0].events.length, 0)
  assert.deepEqual(rows[0].weaponKills, {})
  assert.deepEqual([last.events.length, last.events[0].at, last.events.at(-1).at], [100, 36000, 135000])
  assert.deepEqual([last.kills, last.bestStreak, last.weaponKills.rifle], [105, 105, 105])
})

test('Un apoyo tardío se acredita tras el abandono sin ampliar la estancia ni dar victoria', () => {
  const rows = []
  const log = new MatchLog(row => rows.push(row))
  const p = { id: 'a', name: 'Alba', team: 'red', connected: true, joinedAt: 1000, kills: 0, deaths: 0, streak: 7 }
  const q = { id: 'b', name: 'Sol', team: 'blue', kills: 0, deaths: 1 }
  log.join(p)
  log.leave(p, 9000)
  p.connected = false
  p.kills++
  log.kill(p, q, 'dogs', 12000)
  log.finish(601000, { blue: 0, red: 1, winner: 'red', players: [p, q] })
  const last = rows.at(-1)
  assert.equal(last.status, 'abandoned')
  assert.equal(last.outcome, undefined)
  assert.equal(last.ranking[0].self, true)
  assert.deepEqual([last.kills, last.durationMs, last.events[0].at], [1, 8000, 11000])
})

async function next(socket, event, accepts = () => true) {
  const signal = AbortSignal.timeout(7500)
  let value
  do { [value] = await once(socket, event, { signal }) } while (!accepts(value))
  return value
}

async function setup(t) {
  const database = 'robledo_history_' + randomUUID().replaceAll('-', '')
  const sockets = []
  let svc, url
  async function start() {
    svc = await createService({ uri, database })
    svc.server.listen(0, '127.0.0.1')
    await once(svc.server, 'listening')
    url = 'http://127.0.0.1:' + svc.server.address().port
  }
  t.after(async () => {
    for (const socket of sockets) socket.disconnect()
    await svc?.close()
    const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 6000 })
    try { await mongo.db(database).dropDatabase() } finally { await mongo.close() }
  })
  await start()

  async function register(name) {
    const response = await fetch(url + '/api/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password: randomUUID() })
    })
    assert.equal(response.status, 201)
    const { user } = await response.json()
    return { ...user, cookie: response.headers.get('set-cookie').split(';')[0] }
  }
  async function history(player, path = '', status = 200) {
    const response = await fetch(url + '/api/history' + path, { headers: { cookie: player?.cookie || '' } })
    assert.equal(response.status, status)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    return response.json()
  }
  function join(player, mode = 'public') {
    const socket = io(url, {
      auth: { mode }, autoConnect: false, reconnection: false, forceNew: true,
      transports: ['websocket'], extraHeaders: { Cookie: player.cookie }
    })
    sockets.push(socket)
    player.socket = socket
    const ready = next(socket, mode === 'duel' ? 'duel:queue' : 'welcome')
    socket.connect()
    return ready
  }
  async function restart() {
    await svc.close()
    svc = null
    await start()
  }
  return { get svc() { return svc }, register, history, join, restart }
}

function leave({ socket }) {
  const disconnected = next(socket, 'disconnect')
  socket.emit('leave')
  return disconnected
}

test('Capturas · solo se anota al pescar o abatir, con páginas y récords privados que sobreviven al reinicio', options, async t => {
  const { svc, register, history, join, restart } = await setup(t)
  const [a, b] = await Promise.all(['Cauce', 'Ribera'].map(register))
  await history(null, '/captures', 401)
  for (const query of ['kind=other', 'page=0', 'page=1.5', 'kind=hunt&kind=fish']) {
    await history(a, '/captures?' + query, 400)
  }
  await join(a)
  const m = svc.match, p = m.players.get(a.id)
  const fish = []
  for (let i = 0; i < 10; i++) {
    p.fishing = { kind: i ? 'angling' : 'fishing', lake: !!i, phase: 'reel', progress: .8, lastPull: m.now - 300 }
    const reel = { type: 'fishingAct', phase: 'reel', weight: 500, species: 'inventada' }
    m.action(p, reel)
    m.action(p, reel)
    fish.push(p.fishing.fish.weight)
    delete p.fishing
    delete p.fishBag
    p.cinematic = false
  }
  const deer = m.hunting.wild.reserveDeer(HUNT_DEER, [p])
  m.hunting.hit(p, deer, { zone: 'belly', amount: 6 })
  m.hunting.hit(p, deer, { zone: 'head', amount: 6 })
  m.hunting.hit(p, deer, { zone: 'head', amount: 6 })
  m.hunting.wild.releaseDeer(deer)
  Object.assign(p, RIVER_SPOTS[0], { riverTrip: free(m.now, 'car') })
  const lift = { type: 'crayfishAct', op: 'lift', spot: 0, count: 500 }
  p.riverTrip.nets[0] = { since: m.now, luck: 0 }
  m.action(p, lift)
  assert.equal(p.bag.crayfish, undefined)
  p.riverTrip.nets[0].since -= 60000
  m.action(p, lift)
  m.action(p, lift)
  assert.equal(p.bag.crayfish, 15)
  delete p.riverTrip
  p.cinematic = false
  await leave(a)

  const first = await history(a, '/captures')
  assert.equal(first.total, 12)
  assert.equal(first.pageSize, 8)
  assert.equal(first.captures.length, 8)
  assert.deepEqual(first.summary, {
    fish: 10, hunt: 1, crayfish: 15, bestFish: Math.max(...fish), bestHunt: deer.size, bestCrayfish: 15,
    birds: 0, rareBirds: 0
  })
  const [net, animal] = first.captures
  assert.equal(net.kind, 'crayfish')
  assert.equal(net.count, 15)
  assert.equal(animal.kind, 'hunt')
  assert.equal(animal.zone, 'head')
  assert.equal(animal.points, 6)
  assert.ok(animal.tutorial && animal.damage > 0)
  assert.ok(first.captures.every(r => r.at > 0 && !('userId' in r || '_id' in r || 'id' in r)))
  const other = await history(b, '/captures?userId=' + a.id)
  assert.equal(other.total, 0)
  assert.ok(Object.values(other.summary).every(n => n === 0))
  await restart()
  const last = await history(a, '/captures?kind=fish&page=2')
  assert.equal(last.total, 10)
  assert.equal(last.page, 2)
  assert.deepEqual(last.captures.map(r => r.weight), [fish[1], fish[0]])
  assert.equal(last.captures[1].species, 'carp')
  assert.ok(last.captures[1].tutorial && last.captures[1].released)
  assert.deepEqual(last.summary, first.summary)
})

test('Capturas · el historial privado de pájaros distingue la lección, la captura propia y el botín', options, async t => {
  const { svc, register, history, join, restart } = await setup(t)
  const [a, b] = await Promise.all(['Pluma', 'Alas'].map(register))
  await join(a)
  const m = svc.match, p = m.players.get(a.id)
  const own = rollBird('park', randomUUID(), () => 0)
  const loot = rollBird('vega', randomUUID(), () => .999)
  m.capture(p, birdRecord(lessonBird(), false, m.now - 2, true))
  m.capture(p, birdRecord(own, false, m.now - 1))
  m.capture(p, birdRecord(loot, true, m.now))
  await leave(a)
  await restart()
  const { total, captures, summary } = await history(a, '/captures?kind=birds')
  assert.equal(total, 3)
  assert.equal(summary.birds, 3)
  assert.equal(summary.rareBirds, 1)
  assert.deepEqual(captures.map(r => [r.species, r.loot, r.tutorial]), [
    ['torcaz', true, false], ['gorrion', false, false], ['jilguero', false, true]
  ])
  assert.deepEqual([captures[0].color, captures[0].size, captures[0].price], ['blanca', 'grande', 900])
  assert.ok(captures.every(r => !('id' in r || '_id' in r || 'userId' in r)))
  assert.equal((await history(a, '/captures?kind=hunt')).summary.birds, 3)
  assert.equal((await history(b, '/captures?kind=birds&userId=' + a.id)).total, 0)
})

// El servidor decide si la acción es letal y actualiza sus contadores reales.
function eliminate(match, killer, victim, weapon) {
  const attacker = match.players.get(killer.id)
  const target = match.players.get(victim.id)
  if (attacker.dead) match.spawn(attacker)
  if (target.dead) match.spawn(target)
  target.shieldUntil = 0
  target.hp = 1 // Último impacto de cada arma elegida para el historial.
  assert.ok(match.damage(target, attacker, weapon))
  assert.ok(target.dead)
}

test('La partida pública es privada y una reconexión conserva sus bajas, muertes y rachas', options, async t => {
  const { svc, register, history, join } = await setup(t)
  const [a, b] = await Promise.all(['Plaza', 'Huertas'].map(register))
  await history(null, '', 401)
  assert.equal((await history(a)).total, 0)
  await history(a, '?mode=invalid', 400)
  await history(a, '?page=0', 400)
  await join(a)
  await join(b)
  eliminate(svc.match, a, b, 'pistol')
  const [live] = (await history(a)).matches
  assert.equal(live.status, 'active')
  const alone = next(b.socket, 'roster', data => data.players.length === 1)
  a.socket.disconnect()
  await alone
  assert.equal((await join(a)).me.kills, 1)
  eliminate(svc.match, a, b, 'smg')
  eliminate(svc.match, b, a, 'rifle')
  eliminate(svc.match, a, b, 'pistol')
  await Promise.all([leave(a), leave(b)])

  const { matches, total, summary } = await history(a)
  assert.equal(total, 1)
  assert.deepEqual(matches.map(m => [m.id, m.mode, m.status]), [[live.id, 'public', 'finished']])
  assert.deepEqual([summary.kills, summary.deaths, summary.bestStreak, summary.bestKills], [3, 1, 2, 3])
  assert.ok(!('events' in matches[0]))
  const path = '/' + live.id
  await history(null, path, 401)
  await history(b, path, 404)
  const { match } = await history(a, path)
  assert.ok(!('_id' in match || 'userId' in match))
  assert.equal(match.endedAt - match.startedAt, match.durationMs)
  assert.deepEqual(match.weaponKills, { pistol: 2, smg: 1 })
  assert.deepEqual(match.events.map(e => [e.kind, e.name, e.weapon]), [
    ['kill', b.name, 'pistol'], ['kill', b.name, 'smg'], ['death', b.name, 'rifle'], ['kill', b.name, 'pistol']
  ])
  assert.ok(match.events.every(e => e.at >= 0 && e.at <= match.durationMs))
  const rival = await history(b)
  assert.deepEqual([rival.total, rival.summary.kills, rival.summary.deaths], [1, 1, 3])
  // Salir voluntariamente durante la espera de reaparición sí termina la visita.
  assert.equal(rival.matches[0].status, 'finished')
  const { me } = await join(b)
  assert.deepEqual([me.kills, me.deaths], [0, 0])
  await leave(b)
  const again = await history(b)
  assert.deepEqual([again.total, again.summary.kills, again.summary.deaths], [2, 1, 3])
})

test('El historial de duelo excluye la cola y guarda el resultado, clasificación y abandono', options, async t => {
  const { svc, register, history, join } = await setup(t)
  const group = await Promise.all(['Norte', 'Este', 'Oeste'].map(register))
  for (const player of group) {
    await join(player, 'duel')
    const ready = next(player.socket, 'duel:queue', q => q.players.some(p => p.id === player.id && p.ready))
    player.socket.emit('duel:ready')
    await ready
  }
  assert.equal((await history(group[0])).total, 0)
  const welcomed = Promise.all(group.map(p => next(p.socket, 'welcome')))
  group[0].socket.emit('duel:start')
  const [{ duel }] = await welcomed
  const room = svc.duels.get(duel.id)
  const team = player => room.match.players.get(player.id).team
  const winners = group.filter(player => group.some(other => other !== player && team(other) === team(player)))
  const [winner, quitter] = winners
  const loser = group.find(p => !winners.includes(p))
  eliminate(room.match, winner, loser, 'airstrike')
  await leave(quitter)
  const finished = next(winner.socket, 'duel:result')
  room.endsAt = Date.now() - 1
  const result = await finished

  const { matches: [row], summary } = await history(winner, '?mode=duel')
  assert.equal(summary.wins, 1)
  assert.deepEqual([row.status, row.rank, row.team, row.outcome], ['finished', 1, result.winner, 'win'])
  const { match } = await history(winner, '/' + row.id)
  assert.deepEqual([match.red, match.blue, match.winner], [result.red, result.blue, result.winner])
  assert.deepEqual(match.weaponKills, { airstrike: 1 })
  assert.deepEqual(match.ranking, result.players.map(({ name, team, kills, deaths }) =>
    ({ name, team, kills, deaths, self: name === winner.name })))
  assert.equal((await history(loser)).summary.losses, 1)
  const abandoned = await history(quitter)
  assert.equal(abandoned.matches[0].status, 'abandoned')
  assert.equal(abandoned.summary.wins, 0)

  await join(winner)
  await leave(winner)
  assert.equal((await history(winner)).total, 2)
  const filtered = await history(winner, '?mode=public')
  assert.deepEqual([filtered.total, filtered.summary.kills, filtered.summary.wins], [1, 0, 0])
})

test('Las partidas sin bajas persisten paginadas tras reiniciar el servidor', options, async t => {
  const { register, history, join, restart } = await setup(t)
  const player = await register('Paseante')
  for (let i = 0; i < 10; i++) {
    await join(player)
    await leave(player)
  }
  await join(player)
  await restart()
  const first = await history(player)
  const last = await history(player, '?page=2')
  assert.deepEqual([first.total, first.matches.length, last.matches.length], [11, 10, 1])
  const all = [...first.matches, ...last.matches]
  assert.equal(new Set(all.map(m => m.id)).size, 11)
  assert.equal(all.filter(m => m.status === 'interrupted').length, 1)
  assert.equal(all.filter(m => m.status === 'finished').length, 10)
  assert.ok(all.slice(1).every((m, i) => m.startedAt <= all[i].startedAt))
})
