import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../dist/match.mjs'
import { distance, ITEMS } from '../shared/catalog.js'

// Reloj, posiciones y dispersión fijos. Se conservan el terreno, los muros,
// los coches aparcados y la integración del movimiento de la sala pública.
function scene(x, z, X, Z) {
  const shots = []
  const m = new Match({
    now: 1000, crowd: false, echato: true,
    emit(type) { if (type === 'shot') shots.push(m.now) }
  })
  const p = m.join({ id: 'real', name: 'Ana' }), bot = m.echato
  Object.assign(bot, { x, z, yaw: Math.atan2(x - X, z - Z) })
  Object.assign(p, { x: X, z: Z, shieldUntil: 0 })
  const ai = m.echatoAI = new m.echatoAI.constructor(m, bot, () => .5)
  m.step(0, m.now)
  return { m, p, bot, ai, shots }
}

test('La visión es frontal y de corto alcance. Al recibir daño puede volverse y ver hasta 50 m', () => {
  const { m, p, bot, ai } = scene(-142, -1032, -103, -1032)
  assert.equal(ai.target, p)
  bot.yaw += Math.PI
  ai.scan(m.now)
  assert.equal(ai.target, undefined)
  bot.yaw -= Math.PI
  p.x = -99
  ai.scan(m.now)
  assert.equal(ai.target, undefined)
  bot.yaw += Math.PI
  ai.hurt(p)
  ai.scan(m.now)
  assert.equal(ai.target, p)
  p.x = -89
  ai.scan(m.now)
  assert.equal(ai.target, undefined)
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

test('Puede buscar rivales por calles y fuera del callejero sin teletransportarse', () => {
  for (const route of [[74.68, -1039.66, 12.42, -1047.96], [-207.5, -1059.36, -168.32, -1018.78]]) {
    const { m, bot, p, shots } = scene(...route)
    assert.ok(distance(bot, p) > 50)
    for (let i = 0; i < 1000 && !shots.length; i++) {
      const last = { x: bot.x, z: bot.z }
      m.step(.025, m.now + 25)
      assert.ok(distance(last, bot) <= .176)
    }
    assert.equal(shots.length, 1)
    assert.ok(distance(bot, p) < 40)
  }
})
