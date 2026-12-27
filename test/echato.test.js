import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../dist/match.mjs'
import { KillReplay } from '../online/replay.js'
import { ITEMS, distance } from '../shared/catalog.js'

// Escena con línea de tiro despejada en la Plaza Mayor.
function plaza() {
  const events = [], records = [], replay = new KillReplay()
  const m = new Match({
    now: 1_000_000, crowd: false, echato: true,
    emit(type, data) {
      events.push({ type, ...data, at: m.now })
      if (type === 'feed') replay.feed(data, 'real', m.now)
      if (type === 'shot') replay.shot(data, m.now)
    },
    tell: (id, type, data) => events.push({ type, id, data }),
    record: (...args) => records.push(args)
  })
  const p = m.join({ id: 'real', name: 'Pablo' }), bot = m.echato
  Object.assign(p, m.spawns[0], { shieldUntil: 0 })
  Object.assign(bot, m.spawns[0], { z: -884, yaw: Math.PI, pitch: 0 })
  let seed = 1
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  m.echatoAI = new m.echatoAI.constructor(m, bot, random)
  return { m, p, bot, replay, events, records }
}

test('Un solo Echato, abatible con armas o coche, cambia de calle y no ocupa plaza ni suelta fusiles', () => {
  const { m, p, bot, events, records } = plaza()
  const origin = { ...bot }
  const loot = m.listLoot()
  assert.deepEqual(m.online, [p])
  assert.deepEqual(m.roster().players.map(a => a.id), [p.id])
  p.weapons[0] = { id: 'pistol', mag: 12 }
  m.action(p, { type: 'fire', yaw: 0, pitch: 0 })
  assert.ok(bot.dead)
  assert.ok(events.some(e => e.type === 'shot' && e.hit && e.kill && e.headshot))
  assert.ok(events.some(e => e.type === 'feed' && e.victim === 'Echato' && e.killer === p.name))
  assert.equal(m.damage(bot, p, 'sniper'), false)
  assert.equal(p.kills, 1)
  assert.deepEqual(m.listLoot(), loot)
  m.step(.025, bot.respawnAt - 25)
  assert.ok(bot.dead)
  m.step(.025, bot.respawnAt)
  assert.ok(!bot.dead && bot.life === 2)
  assert.ok(distance(origin, bot) >= 55)
  assert.equal(bot.hp, 100)
  assert.equal(bot.weapons[0].mag, ITEMS.rifle.mag)
  const second = { ...bot }
  m.runOver(p, bot, 100)
  assert.ok(bot.dead)
  m.step(.025, bot.respawnAt)
  assert.ok(distance(second, bot) >= 55)
  assert.deepEqual([...m.combatants()], [p, bot])
  assert.equal(p.kills, 2)
  assert.deepEqual(records, [[p.id, 1, 0], [p.id, 1, 0]])
})

test('Echato ve por cada ventanilla del Montero a quien está delante y respeta su tregua', () => {
  for (const sign of [-1, 1]) {
    const { m, p, bot, events } = plaza()
    const q = m.join({ id: 'otro', name: 'Laura', huntUnlocked: true })
    p.huntUnlocked = true
    q.shieldUntil = 0
    Object.assign(m.montero, m.spawns[0], { yaw: sign * Math.PI / 2 })
    m.mount(p, m.montero)
    m.mount(q, m.montero)
    const [near, far] = sign < 0 ? [q, p] : [p, q]
    const ai = m.echatoAI
    ai.random = () => .5
    near.echatoIgnoreUntil = m.now + 100
    ai.scan(m.now)
    assert.ok(!ai.target)
    m.now += 100
    ai.scan(m.now)
    assert.equal(ai.target, near)
    m.now = ai.reactAt
    ai.engage(near, m.now, .05)
    assert.ok(events.some(e => e.type === 'shot' && e.id === bot.id && e.hit))
    assert.ok(near.hp < 100)
    assert.equal(far.hp, 100)
  }
})

test('Un peatón puede tapar el disparo de Echato sin recibir daño', () => {
  const { m, p, bot, events } = plaza()
  const pedestrian = { id: 0, x: bot.x, y: bot.y, z: -880, hp: 100 }
  m.traffic = { actors: [pedestrian], panic() {}, kill() { assert.fail('Ha matado al peatón') } }
  m.fire(bot)
  assert.equal(pedestrian.hp, 100)
  assert.equal(p.hp, 100)
  assert.ok(!events.find(e => e.type === 'shot').hit)
  pedestrian.x += 3
  m.now = bot.nextShot
  m.fire(bot)
  assert.equal(p.dead, true)
  assert.equal(p.by, 'Echato')
})

test('Echato se acerca andando al último ruido y sigue corriendo en trayectos largos', () => {
  const { m, bot } = plaza()
  const ai = m.echatoAI
  ai.scanAt = ai.clueUntil = m.now + 1000
  for (const [meters, run] of [[6, false], [20, true]]) {
    ai.clue = { x: bot.x, z: bot.z + meters }
    ai.step(.025)
    assert.equal(bot.input.run, run)
    assert.ok(bot.input.forward > 0)
  }
})

test('Combate con Echato, aviso de daño y repetición desde la mira del fusil', () => {
  const { m, p, bot, replay, events, records } = plaza()
  const actors = () => [...m.combatants()].map(a => m.publicState(a))
  const start = m.now
  for (let i = 0; i < 600 && !p.dead; i++) {
    if (i % 2 === 0) replay.state(actors(), m.now)
    m.step(.025, m.now + 25)
  }
  assert.equal(p.by, 'Echato')
  assert.ok(events.some(e => e.type === 'notice' && e.id === p.id && e.data === 'Echato te está disparando'))
  assert.ok(events.some(e => e.type === 'wound' && e.id === p.id && e.data.by === 'Echato' && e.data.damage > 0))
  assert.ok(events.some(e => e.type === 'feed' && e.killer === 'Echato' && e.victim === p.name))
  assert.deepEqual(records, [[p.id, 0, 1]])
  const shots = events.filter(e => e.type === 'shot')
  const delay = shots[0].at - start
  assert.ok(delay >= 730 && delay <= 1100, `Primer disparo tras ${delay} ms`)
  assert.ok(shots.every(s => s.id === bot.id && s.bot && s.weapon === 'rifle'))
  assert.ok(replay.begin(m.privateState(p), actors(), m.now))
  const final = replay.frame(m.now + 5000)
  assert.equal(final.view.id, bot.id)
  assert.equal(final.view.name, 'Echato')
  const fatal = final.shots.at(-1)
  assert.ok(fatal.kill)
  assert.equal(final.view.yaw, Math.atan2(fatal.x - fatal.endX, fatal.z - fatal.endZ))
  assert.equal(final.view.pitch, Math.atan2(fatal.endY - fatal.y, Math.hypot(fatal.endX - fatal.x, fatal.endZ - fatal.z)))
})

test('Echato olvida la baja y da 30 segundos a esa víctima desde que reaparece', () => {
  const { m, p, bot } = plaza()
  const ai = m.echatoAI
  ai.scan(m.now)
  assert.equal(ai.target, p)
  assert.ok(ai.clue)
  m.fire(bot)
  assert.ok(p.dead)
  assert.ok(!ai.target && !ai.clue)

  // Incluso si la reaparición se retrasa, el tiempo empieza al volver a jugar.
  m.step(.025, p.respawnAt + 2000)
  const returned = m.now
  assert.ok(!p.dead)
  Object.assign(p, m.spawns[0])
  m.now = returned + 8000
  assert.ok(m.now > p.shieldUntil)
  ai.heard(p)
  ai.hurt(p)
  ai.scan(m.now)
  assert.ok(!ai.target && !ai.clue && !ai.hurtUntil)

  // Ni una bala destinada a otro rival ni la nueva vida de Echato
  // deben saltarse la tregua. Los demás siguen siendo objetivos válidos.
  m.fire(bot)
  assert.equal(p.hp, 100)
  const other = m.join({ id: 'otro', name: 'Laura' })
  Object.assign(other, m.spawns[0], { x: p.x + 2, shieldUntil: 0 })
  ai.scan(m.now)
  assert.equal(ai.target, other)
  m.disconnect(other)
  m.spawnEchato()
  Object.assign(bot, m.spawns[0], { z: -884, yaw: Math.PI, pitch: 0 })
  m.echatoAI.scan(returned + 29_999)
  assert.ok(!m.echatoAI.target)
  m.echatoAI.scan(returned + 30_000)
  assert.equal(m.echatoAI.target, p)
})

test('Una baja de otro jugador no alarga el escudo frente a Echato', () => {
  const { m, p } = plaza()
  const other = m.join({ id: 'otro', name: 'Laura' })
  m.eliminate(p, other, 'rifle', other.life)
  m.disconnect(other)
  m.step(.025, p.respawnAt)
  Object.assign(p, m.spawns[0])
  m.echatoAI.scan(p.shieldUntil)
  assert.equal(m.echatoAI.target, p)
})

test('Echato sigue necesitando el tiempo de recarga durante toda la sesión', () => {
  const { m, bot } = plaza()
  for (let i = 0; i < 3; i++) {
    bot.weapons[0].mag = 0
    m.step(.025, m.now + 25)
    assert.equal(bot.reloadAt, m.now + ITEMS.rifle.reload)
    m.step(.025, bot.reloadAt - 25)
    assert.equal(bot.weapons[0].mag, 0)
    m.step(.025, bot.reloadAt)
    assert.equal(bot.weapons[0].mag, ITEMS.rifle.mag)
  }
})
