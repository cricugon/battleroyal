import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { MongoClient } from 'mongodb'
import { io } from 'socket.io-client'
import { createService } from '../dist/service.mjs'

const uri = process.env.MONGO_TEST_URI

// Solo adelantamos el detector. El servidor sigue ejecutando sus ticks,
// publicando el marcador y liquidando la partida con el reloj normal.
function activityClock(match) {
  const { activity } = match
  const update = activity.update.bind(activity)
  let now = match.now, until = now
  activity.update = players => {
    const group = [...players]
    while (now < until) {
      now += 250
      update(group, now)
    }
  }
  return ms => { until += ms }
}

async function next(socket, event, accepts = () => true) {
  const signal = AbortSignal.timeout(7500)
  let data
  do { [data] = await once(socket, event, { signal }) } while (!accepts(data))
  return data
}

test('El aviso llega a todos, el bloqueo sobrevive a la reconexión y solo afecta a ese duelo', {
  skip: !uri && 'Requiere MongoDB de prueba.', timeout: 30000
}, async t => {
  const database = 'duel_idle_' + randomUUID().replaceAll('-', '')
  const svc = await createService({ uri, database })
  const sockets = []
  t.after(async () => {
    for (const socket of sockets) socket.disconnect()
    await svc.close()
    const mongo = new MongoClient(uri)
    try { await mongo.db(database).dropDatabase() } finally { await mongo.close() }
  })
  svc.server.listen(0, '127.0.0.1')
  await once(svc.server, 'listening')
  const url = 'http://127.0.0.1:' + svc.server.address().port
  const players = await Promise.all(['Alba', 'Berta', 'Carlos', 'Daniel'].map(async name => {
    const res = await fetch(url + '/api/register', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, password: randomUUID() })
    })
    assert.equal(res.status, 201)
    return { id: (await res.json()).user.id, cookie: res.headers.get('set-cookie').split(';')[0] }
  }))
  async function get(player, path) {
    const res = await fetch(url + '/api/' + path, { headers: { cookie: player.cookie } })
    assert.equal(res.status, 200)
    return res.json()
  }
  function join(p, duelId) {
    const socket = p.socket = io(url, {
      auth: { mode: 'duel', duelId }, autoConnect: false, reconnection: false, forceNew: true,
      transports: ['websocket'], extraHeaders: { Cookie: p.cookie }
    })
    sockets.push(socket)
    const joined = next(socket, duelId ? 'welcome' : 'duel:queue')
    socket.connect()
    return joined
  }
  const all = (event, accepts) => Promise.all(players.map(p => next(p.socket, event, accepts)))
  async function start() {
    for (const p of players) {
      await join(p)
      const ready = next(p.socket, 'duel:queue', q => q.players.some(row => row.id === p.id && row.ready))
      p.socket.emit('duel:ready')
      await ready
    }
    const welcomes = all('welcome')
    players[0].socket.emit('duel:start')
    const data = await welcomes
    for (const { duel, me } of data) {
      assert.equal(duel.inactivity, undefined)
      assert.equal(me.coins, 0)
    }
    return svc.duels.get(data[0].duel.id)
  }
  function finish(room) {
    const results = all('duel:result')
    room.endsAt = Date.now() - 1
    return results
  }

  // El primer aviso por sí solo no impide cobrar al terminar. Ese saldo y
  // la colección de cada cuenta deben seguir intactos tras el siguiente duelo.
  const first = await start()
  const firstWarnings = all('duel:score', s => s.inactivity?.stage === 'warning')
  activityClock(first.match)(76000)
  await firstWarnings
  const previous = await finish(first)
  for (const result of previous) assert.equal(result.reward.coins, 1)

  const room = await start()
  const { match } = room
  const advance = activityClock(match)
  async function reconnect() {
    const left = next(players[1].socket, 'roster', s => s.players.length === 3)
    players[0].socket.disconnect()
    await left
    advance(1000)
    await next(players[1].socket, 'state', s => s.players.length === 3)
    return join(players[0], room.id)
  }
  const attacker = match.players.get(players[0].id)
  attacker.coins = 5
  const warnings = all('duel:score', s => s.inactivity?.stage === 'warning')
  advance(76000)
  for (const { inactivity } of await warnings) {
    assert.equal(inactivity.total, 4)
    assert.equal(inactivity.inactive, 4)
    assert.ok(inactivity.remaining > 0)
  }
  const warned = await reconnect()
  assert.equal(warned.duel.inactivity.stage, 'warning')
  assert.equal(warned.me.coins, 5)
  const running = all('duel:score', s => s.inactivity?.stage === 'warning' && !s.inactivity.paused)
  advance(1000)
  await running
  // El primer aviso deja intactos tanto el dinero transportado como el del suelo.
  const victim = match.online.find(p => p.team !== attacker.team)
  const hasCoins = loot => loot.some(item => item.item === 'coin')
  const dropped = all('loot', hasCoins)
  match.eliminate(victim, attacker, 'pistol', attacker.life)
  await dropped
  assert.equal(match.privateState(attacker).coins, 5)

  const blocked = all('duel:score', s => s.inactivity?.stage === 'blocked')
  const cleared = all('loot', loot => !hasCoins(loot))
  const hidden = all('state', s => !('coins' in s.me))
  advance(61000)
  await Promise.all([blocked, cleared, hidden])
  const resumed = await reconnect()
  assert.equal(resumed.duel.inactivity.stage, 'blocked')
  assert.equal(resumed.me.coins, undefined)
  assert.ok(!hasCoins(resumed.loot))
  match.eliminate(attacker, null, 'fall')
  assert.ok(!hasCoins(match.listLoot()))

  for (const result of await finish(room)) {
    assert.equal(result.rewardsBlocked, true)
    assert.equal(result.winner, attacker.team)
    assert.equal(result.reward, undefined)
    assert.ok(result.players.every(p => p.connected && !p.awards))
  }
  for (const [i, p] of players.entries()) {
    const { user } = await get(p, 'me')
    assert.equal(user.coins, 1)
    assert.equal(user.xp, 40)
    assert.equal(user.level, 1)
    assert.deepEqual(user.ownedSkins, [previous[i].reward.skinId])
    assert.equal(user.skinCounts[previous[i].reward.skinId], 1)
    const { matches } = await get(p, 'history')
    const { match: saved } = await get(p, 'history/' + matches[0].id)
    assert.equal(saved.rewardsBlocked, true)
    assert.equal(saved.reward, undefined)
    assert.equal(saved.ranking.length, 4)
    assert.ok(saved.ranking.every(row => !row.awards))
  }
  const fresh = await start()
  for (const result of await finish(fresh)) {
    assert.ok(!result.rewardsBlocked)
    assert.ok(result.reward.skinId)
    assert.equal(result.reward.coins, 1)
  }
})
