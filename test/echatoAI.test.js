import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../dist/match.mjs'
import { distance, ITEMS } from '../shared/catalog.js'

// Reloj, posiciones y dispersión fijos. Se conservan el terreno, los muros,
// los coches aparcados y la integración del movimiento de la sala pública.
function scene(x, z, X, Z, yaw = Math.atan2(x - X, z - Z)) {
  const shots = []
  const m = new Match({
    now: 1000, crowd: false, echato: true,
    emit(type) { if (type === 'shot') shots.push(m.now) }
  })
  const p = m.join({ id: 'real', name: 'Ana' }), bot = m.echato
  Object.assign(bot, { x, z, yaw })
  Object.assign(p, { x: X, z: Z, shieldUntil: 0 })
  const ai = m.echatoAI = new m.echatoAI.constructor(m, bot, () => .5)
  m.step(0, m.now)
  return { m, p, bot, ai, shots }
}

test('La visión es frontal y ni siquiera al volverse tras un impacto supera los 30 m', () => {
  const { m, p, bot, ai } = scene(-142, -1032, -112, -1032)
  assert.equal(ai.target, p)
  bot.yaw += Math.PI
  ai.scan(m.now)
  assert.equal(ai.target, undefined)
  ai.hurt(p)
  ai.scan(m.now)
  assert.equal(ai.target, p)
  p.x += .05
  ai.scan(m.now)
  assert.equal(ai.target, undefined)
})

test('Ni un disparo ni un impacto lejanos revelan al tirador o dejan pistas', () => {
  const { m, p, ai } = scene(-142, -1032, -111.95, -1032)
  assert.equal(ai.target, undefined)
  ai.heard(p)
  assert.ok(!ai.clue)
  ai.hurt(p)
  ai.scan(m.now)
  assert.equal(ai.target, undefined)
  assert.ok(!ai.clue)
  p.x = -112
  ai.heard(p)
  assert.ok(ai.clue && distance(ai.clue, p) < 4)
})

test('Si el jugador sale de los 30 m entre dos barridos, Echato no abre fuego', () => {
  const { m, p, bot, ai, shots } = scene(-142, -1032, -112, -1032)
  m.now += 1100
  bot.pitch = -.015
  ai.scan(m.now)
  assert.equal(ai.target, p)
  p.x += .05
  m.now += 25
  ai.step(.025)
  assert.equal(ai.target, undefined)
  assert.equal(shots.length, 0)
})

test('La bala de Echato se corta a 30 m y tampoco hiere a quien apenas cruza el límite', () => {
  const { m, p, bot } = scene(-142, -1032, -112, -1032)
  const shots = []
  m.emit = (type, data) => { if (type === 'shot') shots.push(data) }
  bot.pitch = -.015
  for (const meters of [36, 30.05, 30]) {
    p.x = bot.x + meters
    m.now += 1000
    m.fire(bot)
    const shot = shots.at(-1)
    assert.ok(shot)
    const length = Math.hypot(shot.endX - shot.x, shot.endY - shot.y, shot.endZ - shot.z)
    assert.ok(length <= 30 + 1e-6)
    assert.equal(p.hp < 100, meters === 30)
  }
  assert.equal(shots.length, 3)
})

test('Investiga el último ruido sin rastrear al jugador tras un muro ni apuntar al protegido', () => {
  const { m, p, ai } = scene(-41.39, -875.52, -41.39, -850.52)
  ai.heard(p)
  ai.scan(m.now)
  assert.equal(ai.target, undefined)
  const clue = { ...ai.clue }
  assert.ok(distance(clue, p) < 4)
  p.z -= 2
  ai.scan(m.now)
  assert.equal(ai.target, undefined)
  assert.deepEqual(ai.clue, clue)
  p.z = -867
  p.shieldUntil = m.now + 1000
  ai.scan(m.now)
  assert.equal(ai.target, undefined)
  ai.scan(p.shieldUntil)
  assert.equal(ai.target, p)
})

test('Echato conserva un 70 % de su precisión anterior con el mismo daño por acierto', () => {
  const { m, p, bot, ai, shots } = scene(-41.39, -875.52, -29.39, -875.52)
  // A 12 m el torso ocupa unos 53 de cada 100 puntos de la dispersión
  // original. Recorrer la nueva banda completa sin mover a los dos rivales.
  let hits = 0
  for (let i = 0; i < 100; i++) {
    ai.random = () => (i + .5) / 100
    bot.weapons[0].mag = ITEMS.rifle.mag
    p.hp = 100
    m.now += 1500
    ai.engage(p, m.now, .025)
    if (p.hp < 100) {
      assert.equal(p.hp, 100 - ITEMS.rifle.damage)
      hits++
    }
  }
  assert.equal(shots.length, 100)
  assert.ok(hits >= 36 && hits <= 39, `${hits} aciertos de 100`)
})

test('Interrumpe las ráfagas cuando se cruza un peatón y respeta las pausas de tiro', () => {
  const { m, p, bot, ai, shots } = scene(-41.39, -875.52, -29.39, -875.52)
  const npc = { x: bot.x + 5, y: bot.y, z: bot.z, hp: 100 }
  m.traffic = { actors: [npc], panic() {} }
  // Mantener quietos a los tres para comprobar el rayo del fusil.
  const tick = () => { m.now += 25; ai.step(.025) }
  for (let i = 0; i < 50; i++) tick()
  assert.equal(shots.length, 0)
  npc.z += 3
  for (let i = 0; i < 60 && !p.dead; i++) tick()
  assert.equal(shots.length, 3)
  assert.ok(shots[1] - shots[0] < 200)
  assert.ok(shots[2] - shots[1] >= 600)
  assert.equal(npc.hp, 100)
})

test('Herido en la plaza busca cobertura, se agacha y vuelve a asomarse', () => {
  const { m, p, bot, ai, shots } = scene(-41.39, -875.52, -29.39, -875.52)
  ai.hurt(p)
  let crouched = false
  for (let i = 0; i < 320 && !shots.length; i++) {
    m.step(.025, m.now + 25)
    if (bot.stance === 'crouch') {
      assert.equal(shots.length, 0)
      crouched = true
    }
  }
  assert.ok(crouched)
  assert.equal(shots.length, 1)
  assert.equal(bot.stance, 'stand')
})

test('Patrulla por calles y fuera del callejero sin teletransportarse ni seguir a rivales lejanos', () => {
  for (const [x, z] of [[74.68, -1039.66], [-207.5, -1059.36]]) {
    // Misma posición, orientación y azar del bot. Solo cambia el lugar del jugador.
    const a = scene(x, z, -142, -1032, 0)
    const b = scene(x, z, -41.39, -875.52, 0)
    let traveled = 0
    for (let i = 0; i < 240; i++) {
      const last = { x: a.bot.x, z: a.bot.z }
      for (const { m, bot, p, ai } of [a, b]) {
        m.step(.025, m.now + 25)
        assert.ok(distance(bot, p) > 30)
        assert.ok(!ai.target && !ai.clue)
      }
      assert.equal(distance(a.bot, b.bot), 0)
      const step = distance(last, a.bot)
      assert.ok(step <= .176)
      traveled += step
    }
    assert.ok(traveled > 5)
    assert.equal(a.shots.length + b.shots.length, 0)
  }
})
