import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { MongoClient } from 'mongodb'
import { io } from 'socket.io-client'
import { createService } from '../dist/service.mjs'
import { inBounds } from '../shared/perimeter.js'

const uri = process.env.MONGO_TEST_URI

function next(player, event, matches = () => true) {
  const { socket } = player
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, receive)
      reject(new Error('No llegó ' + event + ' a ' + player.name))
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

test('La cola elige administrador y cada duelo conserva sus equipos, sus bajas y su clasificación', {
  skip: !uri && 'Define MONGO_TEST_URI para probar con una base temporal.',
  timeout: 45000
}, async t => {
  const database = 'robledo_duel_test_' + randomUUID().replaceAll('-', '')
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

  async function register(name) {
    const response = await fetch(url + '/api/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password: randomUUID() })
    })
    assert.equal(response.status, 201)
    const { user } = await response.json()
    return { ...user, cookie: response.headers.get('set-cookie').split(';')[0] }
  }
  function join(player, auth = { mode: 'duel' }, event = auth.mode === 'duel' ? 'duel:queue' : 'welcome') {
    player.socket = io(url, {
      auth, autoConnect: false, reconnection: false, forceNew: true,
      transports: ['websocket'], extraHeaders: { Cookie: player.cookie }
    })
    sockets.push(player.socket)
    const joined = next(player, event)
    player.socket.connect()
    return joined
  }
  function ready(player) {
    const queued = next(player, 'duel:queue', q => q.players.some(p => p.id === player.id && p.ready))
    player.socket.emit('duel:ready')
    return queued
  }
  function start(players) {
    const welcomed = Promise.all(players.map(p => next(p, 'welcome')))
    players[0].socket.emit('duel:start')
    return welcomed
  }
  function finish(room, players) {
    // Adelantamos únicamente el final. El bucle del servidor resuelve la partida.
    const results = Promise.all(players.map(p => next(p, 'duel:result')))
    room.endsAt = Date.now() - 1
    return results
  }

  const [outside, first, admin, b, c, late] = await Promise.all(
    ['Plaza', 'Primero', 'Segundo', 'Tercero', 'Cuarto', 'Quinto'].map(register)
  )
  await join(outside, {})
  const leaks = []
  outside.socket.onAny(event => {
    if (event.startsWith('duel:') || event === 'feed' || event === 'shot') leaks.push(event)
  })
  assert.equal((await join(first)).adminId, first.id)
  await ready(first)
  first.socket.emit('duel:start')
  const queue = await join(admin)
  assert.deepEqual(queue.players.map(p => p.id), [first.id, admin.id])
  assert.equal(queue.adminId, first.id)
  assert.equal(queue.players[1].ready, false)
  const avatar = { body: 1, hair: 8, hairColor: 2, skin: 1, outfit: 4, glasses: 1 }
  const change = next(first, 'duel:queue', q => q.players[1]?.avatar)
  const saved = await fetch(url + '/api/avatar', {
    method: 'POST', headers: { Cookie: admin.cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(avatar)
  })
  assert.equal(saved.status, 200)
  assert.deepEqual((await change).players[1].avatar, avatar)
  // El administrador aún no puede empezar mientras otro carga el mapa.
  const transfer = next(admin, 'duel:queue', q => q.adminId === admin.id)
  first.socket.emit('duel:start')
  first.socket.emit('leave')
  assert.deepEqual((await transfer).players.map(p => p.id), [admin.id])
  await ready(admin)
  await join(b)
  await ready(b)
  b.socket.emit('duel:start')
  const queued = await join(c)
  assert.equal(queued.adminId, admin.id)
  assert.equal(queued.players.length, 3)
  assert.equal(svc.duels.size, 0)
  await ready(c)

  const group = [admin, b, c]
  const started = Date.now()
  const welcomes = await start(group)
  const { duel, players } = welcomes[0]
  assert.ok(duel.remaining > 0 && duel.remaining <= 600000)
  assert.equal(duel.red + duel.blue, 0)
  const room = svc.duels.get(duel.id)
  assert.ok(svc.match.echato)
  assert.equal(room.match.echato, undefined)
  assert.equal(room.match.echatoAI, undefined)
  assert.ok(svc.match.cars.some(car => car.z < -2250))
  assert.ok(svc.match.listLoot().some(item => item.z < -2250))
  assert.ok(room.endsAt >= started + 600000 && room.endsAt <= Date.now() + 600000)
  assert.notEqual(room.match, svc.match)
  const teams = list => list.map(p => [p.id, p.team]).sort()
  assert.deepEqual(players.map(p => p.id).sort(), group.map(p => p.id).sort())
  for (const [index, data] of welcomes.entries()) {
    assert.ok(!('echato' in data))
    assert.ok(!('echatoRadar' in data))
    assert.ok([...data.cars, ...data.loot].every(q => inBounds(q.x, q.z, 0, true)))
    assert.equal(data.duel.id, duel.id)
    assert.equal(data.me.id, group[index].id)
    assert.equal(data.me.team, players.find(p => p.id === data.me.id).team)
    assert.deepEqual(teams(data.players), teams(players))
    assert.deepEqual(data.players.find(p => p.id === admin.id).avatar, avatar)
  }
  const blue = players.filter(p => p.team === 'blue')
  const red = players.filter(p => p.team === 'red')
  assert.deepEqual([blue.length, red.length].sort(), [1, 2])
  const [killer, ally] = blue.length === 2 ? blue : red
  const [victim] = blue.length === 1 ? blue : red
  const shooter = group.find(p => p.id === killer.id)
  const observer = group.find(p => p.id === ally.id)
  const enemy = group.find(p => p.id === victim.id)

  // La siguiente cola debe poder jugar sin mezclarse con los tres primeros.
  const fresh = await join(first)
  assert.deepEqual(fresh.players.map(p => p.id), [first.id])
  await ready(first)
  // Conocer el identificador de otra partida no da derecho a entrar.
  await join(late, { mode: 'duel', duelId: duel.id }, 'connect_error')
  await join(late)
  await ready(late)
  const [{ duel: other }] = await start([first, late])
  assert.notEqual(other.id, duel.id)
  assert.equal(svc.duels.size, 2)
  first.socket.on('feed', e => { if (e.killer) leaks.push('feed') })
  first.socket.on('shot', () => leaks.push('shot'))
  first.socket.on('duel:score', s => { if (s.red || s.blue) leaks.push('duel:score') })
  const live = await next(observer, 'state')
  assert.deepEqual(teams(live.players), teams(players))
  assert.deepEqual((await next(outside, 'state')).players.map(p => p.id), [outside.id])
  const response = await fetch(url + '/api/players', { headers: { Cookie: outside.cookie } })
  assert.equal(response.status, 200)
  const online = (await response.json()).players
  const duelists = [...group, first, late]
  assert.deepEqual(online.map(p => [p.id, p.mode]).sort(), [
    [outside.id, 'Todos contra todos'], ...duelists.map(p => [p.id, 'Duelo por equipos'])
  ].sort())
  assert.ok(online.every(p => !('team' in p)))
  assert.deepEqual(online.find(p => p.id === admin.id).avatar, avatar)

  const { match } = room
  const attacker = match.players.get(killer.id)
  const friend = match.players.get(ally.id)
  const target = match.players.get(victim.id)
  // El aliado queda en la línea de tiro hacia un rival. El servidor resuelve
  // la trayectoria, la baja y el punto con la misma acción que usa el navegador.
  const plaza = match.spawns[0]
  Object.assign(attacker, plaza)
  Object.assign(friend, plaza, { z: plaza.z - 1.75, shieldUntil: 0 })
  Object.assign(target, plaza, { z: plaza.z - 3.5, shieldUntil: 0 })
  attacker.weapons[0] = { id: 'pistol', mag: 12 }
  assert.equal(match.damage(friend, attacker, 'pistol'), false)
  // La plaza tiene pendiente. Calcula la mira después de que la simulación
  // haya actualizado la altura de los tres jugadores en sus nuevas posiciones.
  await next(observer, 'state', s => s.players.some(p => p.id === killer.id && p.weapon === 'pistol'))
  const point = Promise.all([
    next(observer, 'duel:score', s => s[killer.team] === 1),
    next(observer, 'shot'),
    next(enemy, 'state', s => s.me.dead),
    next(observer, 'roster', s => s.players.some(p => p.id === killer.id && p.kills === 1)),
    next(outside, 'roster', s => s.players.some(p => p.id === killer.id && p.kills === 1)),
    ...group.map(player => next(player, 'feed', e => e.killer === killer.name))
  ])
  shooter.socket.emit('action', { type: 'fire', yaw: 0, pitch: Math.atan2(target.y-attacker.y,3.5) })
  const [score, shot, fallen, localScores, allScores, ...feeds] = await point
  assert.deepEqual(teams(localScores.players), teams(players))
  assert.equal(allScores.players.length, online.length)
  assert.ok(allScores.players.every(p => !('team' in p)))
  assert.equal(allScores.players.find(p => p.id === victim.id).deaths, 1)
  assert.equal(shot.id, killer.id)
  assert.equal(shot.kill, true)
  assert.equal(shot.headshot, true)
  assert.equal(friend.hp, 100)
  assert.equal(score[victim.team], 0)
  for (const feed of feeds) assert.deepEqual(feed, {
    killer: killer.name, killerId: killer.id, killerTeam: killer.team,
    victim: victim.name, victimId: victim.id, victimTeam: victim.team, weapon: 'pistol'
  })
  assert.equal(fallen.me.by, killer.name)
  assert.equal(fallen.me.byTeam, killer.team)
  assert.ok(fallen.players.every(p => !('byTeam' in p)))
  // Probamos aquí el transporte de la recompensa. Los umbrales de bajas
  // se comprueban con el reloj controlado en streaks.test.js.
  attacker.uavs = 1
  const active = Promise.all([shooter, observer].map(p => next(p, 'state', s => s.me.uav > 0)))
  shooter.socket.emit('action', { type: 'uav' })
  const [pilot, teammate] = await active
  assert.equal(pilot.me.uav, teammate.me.uav)
  assert.equal(pilot.me.uavs, 0)
  assert.ok(pilot.players.every(p => !('uav' in p) && !('streak' in p)))
  assert.equal((await next(enemy, 'state')).me.uav, 0)
  assert.equal((await next(first, 'state')).me.uav, 0)
  assert.equal((await next(outside, 'state')).support, undefined)
  const respawn = next(enemy, 'state', s => !s.me.dead && s.me.life > fallen.me.life)
  target.respawnAt = Date.now() - 1
  const { me } = await respawn
  assert.equal(me.by, null)
  assert.equal(me.byTeam, null)
  const tick = await next(observer, 'duel:score', s => s.remaining < score.remaining)
  assert.equal(tick[killer.team], 1)

  // Ambos equipos reciben el recorrido de la misma jauría, incluso durante
  // la protección de reaparición. El otro duelo sigue sin perros.
  attacker.streak = 6
  match.streaks.award(match, attacker, attacker.life)
  const views = await Promise.all(group.map(p => next(p, 'state', s => s.support.dogs.length)))
  const dog = views[0].support.dogs[0]
  assert.equal(dog.team, killer.team)
  for (const view of views) assert.ok(view.support.dogs.some(d => d.id === dog.id))
  const moved = s => s.support.dogs.some(d => d.id === dog.id && Math.hypot(d.x - dog.x, d.z - dog.z) > .5)
  await Promise.all(group.map(p => next(p, 'state', moved)))
  assert.deepEqual((await next(first, 'state')).support.dogs, [])

  const left = next(observer, 'roster', s => !s.players.some(p => p.id === killer.id))
  const offline = next(outside, 'roster', s => !s.players.some(p => p.id === killer.id))
  shooter.socket.disconnect()
  const [, disconnected] = await Promise.all([left, offline])
  assert.equal(disconnected.players.length, online.length - 1)
  const resumed = await join(shooter, { mode: 'duel', duelId: duel.id }, 'welcome')
  assert.equal(resumed.me.team, killer.team)
  assert.equal(resumed.me.kills, 1)
  assert.ok(resumed.me.uav > 0 && resumed.me.uav < pilot.me.uav)
  assert.equal(resumed.duel[killer.team], 1)
  const departed = next(observer, 'roster', s => !s.players.some(p => p.id === killer.id))
  shooter.socket.emit('leave')
  await departed
  const [result, copy] = await finish(room, [observer, enemy])
  assert.deepEqual(result, copy)
  assert.deepEqual(result.players.find(p => p.id === admin.id).avatar, avatar)
  assert.equal(result.winner, killer.team)
  assert.equal(result[killer.team], 1)
  assert.equal(result[victim.team], 0)
  assert.deepEqual(result.players.map(p => [p.id, p.kills, p.deaths]), [
    [killer.id, 1, 0], [ally.id, 0, 0], [victim.id, 0, 1]
  ])
  assert.equal(result.players[0].connected, false)
  assert.equal(svc.duels.has(duel.id), false)
  assert.equal(svc.duels.size, 1)
  // Una caída de red al terminar permite recuperar la clasificación.
  const alone = next(first, 'roster', s => s.players.length === 1)
  late.socket.disconnect()
  await alone
  const [draw] = await finish(svc.duels.get(other.id), [first])
  const duplicate = await join(late, { mode: 'duel', duelId: other.id }, 'duel:result')
  assert.deepEqual(draw, duplicate)
  assert.equal(draw.winner, null)
  assert.equal(draw.red + draw.blue, 0)
  assert.equal(draw.players.length, 2)
  assert.equal(svc.duels.size, 0)
  assert.deepEqual(leaks, [])
  assert.equal(outside.socket.connected, true)
})
