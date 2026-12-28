import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import { MongoClient } from 'mongodb'
import { io } from 'socket.io-client'
import { createService } from '../dist/service.mjs'
import { decodeAvatar } from '../shared/avatar.js'
import { FRAME_VERSION, decodeFrame } from '../shared/stateFrames.js'

const uri = process.env.MONGO_TEST_URI

// Los eventos de posición son volátiles. Esperamos a que el cliente reciba
// el estado relevante sin exigir que reciba cada paso del servidor.
function next(socket, event, matches = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, receive)
      reject(new Error('No llegó ' + event + ' por ' + socket.io.opts.transports[0] + ' para ' + matches))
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
  async function roster(cookie) {
    const res = await fetch(url + '/api/players', { headers: { cookie } })
    assert.equal(res.status, 200)
    const data = await res.json()
    assert.ok(Number.isFinite(data.serverTime))
    return data.players
  }
  function client(cookie, transport, userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)') {
    const socket = io(url, {
      autoConnect: false, reconnection: false, forceNew: true,
      transports: [transport], extraHeaders: { Cookie: cookie, 'User-Agent': userAgent }
    })
    sockets.push(socket)
    return socket
  }
  async function enter(socket, event = 'welcome') {
    const ready = next(socket, event)
    socket.connect()
    return ready
  }

  assert.equal((await fetch(url + '/api/players')).status, 401)
  const credentials = { name: 'PilotoUno', password: randomUUID() }
  const avatar = { body: 0, hair: 3, hairColor: 5, skin: 2, outfit: 3, glasses: 1 }
  const one = await api('register', { ...credentials, avatar })
  const two = await api('register', { name: 'PilotoDos', password: randomUUID() })
  // El historial previo se suma una sola vez, incluso al cambiar de dispositivo.
  const users = verification.db(database).collection('users')
  await users.updateOne({ name: two.user.name }, {
    $set: { kills: 6, deaths: 3, createdAt: new Date('2024-07-14T12:00:00Z') }
  })
  const alternate = await api('login', credentials)
  assert.equal(alternate.user.id, one.user.id)
  assert.notEqual(alternate.cookie, one.cookie)
  assert.deepEqual(await roster(one.cookie), [])
  const a = client(one.cookie, 'websocket')
  const b = client(two.cookie, 'polling', 'Mozilla/5.0 (Linux; Android 14) Chrome/125.0 Mobile')
  // Partida mixta: una pestaña abierta con la versión anterior y un móvil
  // actualizado por sondeo. Procesar incluso los paquetes entre dos esperas.
  const bases = []
  b.auth = { frames: FRAME_VERSION }
  b.on('state', frame => Object.assign(frame, decodeFrame(bases, frame)))
  const welcome = await enter(a)
  assert.equal(welcome.me.id, one.user.id)
  assert.deepEqual(welcome.me.avatar, avatar)
  assert.ok(Number.isFinite(welcome.serverTime) && Math.abs(Date.now()-welcome.serverTime)<5000)
  assert.ok(welcome.loot.length > 0)
  assert.ok(welcome.crowd.length > 0)
  assert.ok(Number.isFinite(welcome.echatoRadar.x) && Number.isFinite(welcome.echatoRadar.z))
  assert.equal(welcome.cars.length,svc.match.cars.length)
  const clock = await a.timeout(3000).emitWithAck('clock')
  assert.ok(Math.abs(Date.now()-clock)<3000)
  const anonymous = await enter(client('', 'polling'), 'connect_error')
  assert.match(anonymous.message, /sesión/i)
  const duplicate = await enter(client(alternate.cookie, 'websocket'), 'connect_error')
  assert.match(duplicate.message, /cuenta/i)
  assert.equal(svc.match.online.length, 1)

  const peer = (state, id) => state.players.find(p => p.id === id)
  const both = state => state.players.length === 2
  const [rosterA, rosterB, joined, bWelcome] = await Promise.all([
    next(a, 'roster', both), next(b, 'roster', both), next(a, 'feed'), enter(b)
  ])
  assert.deepEqual(joined, { text: two.user.name + ' ha entrado' })
  assert.deepEqual(rosterA.players, rosterB.players)
  assert.deepEqual(await roster(one.cookie), rosterA.players)
  const desktop = peer(rosterA, one.user.id), mobile = peer(rosterA, two.user.id)
  assert.deepEqual(desktop.avatar, avatar)
  assert.deepEqual(peer(bWelcome, one.user.id).avatar, avatar)
  assert.equal(desktop.device, 'pc')
  assert.equal(desktop.mode, 'Todos contra todos')
  assert.ok(Number.isFinite(rosterA.serverTime))
  assert.ok(mobile.joinedAt >= welcome.serverTime && mobile.joinedAt <= rosterA.serverTime)
  // Esta lista explícita también excluye cabeceras, credenciales, posición y mochila.
  assert.deepEqual(mobile, {
    id: two.user.id, name: two.user.name, mode: 'Todos contra todos', device: 'mobile', joinedAt: mobile.joinedAt,
    memberSince: '2024-07', level: 1, kills: 0, deaths: 0, totalKills: 6, totalDeaths: 3
  })
  assert.equal(bWelcome.me.id, two.user.id)
  assert.ok(bWelcome.serverTime >= welcome.serverTime && Math.abs(Date.now()-bWelcome.serverTime)<5000)
  assert.equal(bWelcome.players.length, 2)
  assert.equal(a.io.engine.transport.name, 'websocket')
  assert.equal(b.io.engine.transport.name, 'polling')
  const [beforeA, beforeB] = await Promise.all([next(a, 'state', both), next(b, 'state', both)])
  assert.ok(!beforeA.p && beforeB.p.length === 2)
  assert.equal(peer(beforeB, one.user.id).name, one.user.name)
  assert.equal(peer(beforeA, two.user.id).name, two.user.name)
  assert.ok(!('bag' in peer(beforeB, one.user.id)))
  assert.ok(!('weapons' in peer(beforeA, two.user.id)))
  assert.deepEqual(decodeAvatar(peer(beforeB, one.user.id).avatarCode), avatar)
  assert.ok(!('avatar' in peer(beforeB, one.user.id)))
  assert.ok(!('avatarCode' in peer(beforeA, two.user.id)))

  // Solo se espacian las posiciones y el tráfico de la pestaña oculta.
  // Los cambios de plantilla siguen llegando y el otro jugador sigue activo.
  const background = async hidden => {
    a.emit('background', hidden)
    await a.timeout(3000).emitWithAck('clock')
  }
  await background(true)
  let states = 0, crowds = 0
  const onState = () => states++
  const onCrowd = () => crowds++
  a.on('state', onState)
  a.on('crowd', onCrowd)
  for (let i = 0; i < 7; i++) await next(b, 'state', both)
  assert.ok(states <= 1 && crowds <= 1)
  await background(false)
  const previous = states
  for (let i = 0; i < 6; i++) await next(b, 'state', both)
  assert.ok(states >= previous + 3)
  a.off('state', onState)
  a.off('crowd', onCrowd)

  // Otra sesión de la misma cuenta edita el aspecto durante la partida.
  const edited = { ...avatar, outfit: 6, hair: 7 }
  const changed = next(b, 'roster', s => peer(s, one.user.id)?.avatar?.outfit === edited.outfit)
  await api('avatar', edited, alternate.cookie)
  assert.deepEqual(peer(await changed, one.user.id).avatar, edited)
  const current = await next(b, 'state', s => peer(s, one.user.id).avatarCode !== beforeA.me.avatarCode)
  assert.deepEqual(decodeAvatar(peer(current, one.user.id).avatarCode), edited)

  // El jugador en la cola de duelo no debe recibir bajas de la partida pública.
  const waiting = await api('register', { name: 'EnCola', password: randomUUID() })
  const queued = client(waiting.cookie, 'websocket')
  queued.auth = { mode: 'duel' }
  const leaks = []
  queued.on('feed', event => leaks.push(event))
  const [withQueue] = await Promise.all([
    next(a, 'roster', s => s.players.length === 3), enter(queued, 'duel:queue')
  ])
  const waitingProfile = peer(withQueue, waiting.user.id)
  assert.equal(waitingProfile.mode, 'Cola de duelo')
  assert.ok(Number.isFinite(waitingProfile.joinedAt))
  assert.deepEqual(Object.keys(waitingProfile).sort(), Object.keys(mobile).sort())
  assert.deepEqual(await roster(waiting.cookie), withQueue.players)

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
  // Se transmite la posición al circular y un evento fiable al aparcar,
  // incluso si el otro jugador usa el transporte por sondeo HTTP.
  const car = match.cars[0]
  const original = match.carState(car)
  Object.assign(p,{x:car.x,z:car.z+2,y:car.y,vx:0,vz:0})
  const driving = next(b,'state',s=>peer(s,p.id).vehicle===car.id)
  a.emit('action',{type:'enter',id:car.id})
  const driver = peer(await driving,p.id)
  assert.equal(driver.weapon,null)
  assert.equal(driver.speed,0)
  match.harmCar(car,900)
  const parked = next(b,'parked',s=>s.id===car.id)
  a.emit('action',{type:'exit'})
  assert.deepEqual(await parked,match.carState(car))
  assert.equal(car.driver,null)
  assert.equal(car.integrity,50)
  // Adelantar solo el vencimiento del coche, sin alterar los relojes de red.
  const carUpdates = [a,b].map(socket=>next(socket,'parked',s=>s.id===car.id&&s.integrity===100))
  car.returnAt=Date.now()
  assert.deepEqual(await Promise.all(carUpdates),[original,original])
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
    next(b, 'loot', items => items.some(l => l.item === 'sniper' && l.mag === 3 && l.id !== sniper.id)),
    next(a, 'roster', s => peer(s, p.id)?.kills === 1),
    next(b, 'roster', s => peer(s, q.id)?.deaths === 1),
    next(a, 'feed'), next(b, 'feed')
  ])
  const dx = target.x - shooter.x, dz = target.z - shooter.z
  a.emit('action', {
    type: 'fire',
    yaw: Math.atan2(-dx, -dz),
    pitch: Math.atan2(target.y - shooter.y, Math.hypot(dx, dz))
  })
  const [shotA, shotB, winner, loser, drops, scoresA, scoresB, feedA, feedB] = await fallen
  assert.deepEqual(feedA, {
    killer: one.user.name, killerId: one.user.id, killerTeam: null,
    victim: two.user.name, victimId: two.user.id, victimTeam: null, weapon: 'pistol'
  })
  assert.deepEqual(feedB, feedA)
  assert.deepEqual(scoresA.players, scoresB.players)
  const firstProfile = { ...desktop, avatar: edited, kills: 1, totalKills: 1 }
  const secondProfile = { ...mobile, deaths: 1, totalDeaths: 4 }
  assert.deepEqual(peer(scoresA, p.id), firstProfile)
  assert.deepEqual(peer(scoresA, q.id), secondProfile)
  assert.deepEqual(peer(scoresA, waiting.user.id), waitingProfile)
  assert.deepEqual(shotA, shotB)
  assert.ok(shotA.hit && shotA.kill)
  assert.ok(shotA.headshot)
  assert.equal(winner.me.weapons[0].mag, pistol.mag - 1)
  assert.equal(loser.me.by, one.user.name)
  assert.equal(loser.me.byTeam, null)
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
  assert.equal(me.by, null)
  assert.equal(me.byTeam, null)
  assert.equal(queued.connected, true)
  assert.deepEqual(leaks, [])
  assert.equal(me.hp, 100)
  assert.ok(me.shield > 0)

  // Se leen los incrementos mediante una segunda conexión a MongoDB.
  const until = Date.now() + 5000
  const updated = () => users.countDocuments({ $or: [
    { name: one.user.name, kills: 1, deaths: 0 },
    { name: two.user.name, kills: 6, deaths: 4 }
  ] })
  while (await updated() !== 2 && Date.now() < until) {
    await sleep(30)
  }
  assert.equal(await updated(), 2)
  assert.equal((await api('me', undefined, one.cookie)).user.kills, 1)
  assert.equal((await api('me', undefined, two.cookie)).user.deaths, 4)

  // Durante la reserva por reconexión, el jugador ya no figura como conectado.
  const left = next(a, 'roster', s => !peer(s, q.id))
  b.disconnect()
  const remaining = await left
  assert.equal(remaining.players.length, 2)
  assert.deepEqual(peer(remaining, p.id), firstProfile)
  assert.deepEqual(peer(remaining, waiting.user.id), waitingProfile)
  assert.deepEqual(await roster(two.cookie), remaining.players)
  await api('avatar', avatar, two.cookie)
  const c = client(two.cookie, 'websocket')
  const [returned, resumed] = await Promise.all([next(a, 'roster', s => s.players.length === 3), enter(c)])
  assert.equal(resumed.me.deaths, 1)
  assert.deepEqual(resumed.me.avatar, avatar)
  assert.deepEqual(peer(returned, q.id), { ...secondProfile, device: 'pc', avatar })
  assert.deepEqual(await roster(one.cookie), returned.players)

  // El servidor comparte el mismo Echato con los dos clientes. Cuando
  // uno se aleja sigue recibiendo la señal del radar y el parte de bajas.
  const bot = match.echato
  assert.equal(bot.name, 'Echato')
  match.echatoAI.step = () => {} // Inmovilizar al tirador para aislar la entrega de eventos.
  Object.assign(bot, plaza, { input: { forward: 0, right: 0, yaw: 0 }, vx: 0, vz: 0, pitch: .6, stance: 'stand', nextShot: 0, reloadAt: 0 })
  Object.assign(p, plaza, { z: plaza.z + 4 })
  Object.assign(q, plaza, { z: plaza.z + 8 })
  for (const socket of [a, c]) {
    const local = await next(socket, 'state', s => s.echato?.x === plaza.x)
    assert.equal(local.echato.id, bot.id)
    assert.equal(local.echato.bot, true)
    assert.deepEqual(local.echatoRadar, { x: local.echato.x, z: local.echato.z })
    assert.equal(local.players.length, 2)
    assert.ok(!local.players.some(peer => peer.bot))
  }
  Object.assign(q, match.spawns.find(s => Math.hypot(s.x - bot.x, s.z - bot.z) > 130))
  const far = await next(c, 'state', s => !('echato' in s))
  assert.deepEqual(far.echatoRadar, { x: plaza.x, z: plaza.z })
  const remoteShots = []
  c.on('shot', s => { if (s.id === bot.id) remoteShots.push(s) })
  const localShot = next(a, 'shot', s => s.id === bot.id)
  match.fire(bot)
  assert.equal((await localShot).weapon, 'rifle')
  const messages = [a, c].map(s => next(s, 'feed', f => f.victimId === bot.id))
  match.damage(bot, p, 'sniper')
  const [localFeed, remoteFeed] = await Promise.all(messages)
  assert.deepEqual(localFeed, remoteFeed)
  assert.equal(remoteFeed.victim, 'Echato')
  assert.equal(remoteFeed.killer, p.name)
  const down = await next(a, 'state', s => s.echato?.dead)
  assert.ok(!('echatoRadar' in down))
  assert.deepEqual(remoteShots, [])
  assert.deepEqual(leaks, [])

  const backToTwo = next(a, 'roster', both)
  queued.disconnect()
  assert.ok(!peer(await backToTwo, waiting.user.id))
  const closed = next(c, 'disconnect')
  const alone = next(a, 'roster', s => s.players.length === 1)
  await api('logout', {}, two.cookie)
  await closed
  assert.deepEqual((await alone).players, [{ ...firstProfile, kills: 2, totalKills: 2 }])
  assert.equal((await fetch(url + '/api/players', { headers: { cookie: two.cookie } })).status, 401)
  assert.equal(svc.match.online.length, 1)
  assert.equal(a.connected, true)
  assert.equal((await api('me', undefined, two.cookie)).user, null)
})
