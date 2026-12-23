import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../dist/match.mjs'
import { ITEMS } from '../shared/catalog.js'

// Dos jugadores en la Plaza Mayor, de frente, sin tiempo de gracia.
function partida() {
  const events = []
  const m = new Match({ now: 1_000_000, crowd: false, emit(type, data) {
    events.push({ type, ...data })
  } })
  m.loot.clear()
  m.spawns = [m.spawns[0]]
  const [a, b] = ['Ana', 'Paco'].map(name => m.join({ id: name, name }))
  a.shieldUntil = b.shieldUntil = 0
  b.z = a.z - 1.15
  events.length = 0
  const atacar = (yaw = 0) => m.action(a, { type: 'fire', yaw, pitch: 0 })
  const avanzar = ms => m.step(0, m.now + ms)
  function recoger(item) {
    m.addLoot(a, item, 1, ITEMS[item].mag ?? 0)
    const loot = m.listLoot().find(l => l.item === item)
    m.action(a, { type: 'pickup', id: loot.id })
  }
  return { m, a, b, events, atacar, avanzar, recoger }
}

test('Sin armas, dos puñetazos alternos con espera obligatoria y una única baja', () => {
  const { m, a, b, events, atacar, avanzar } = partida()
  atacar()
  assert.equal(b.hp, 50)
  avanzar(549)
  atacar()
  assert.equal(b.hp, 50)
  avanzar(1)
  atacar()
  assert.ok(b.dead)
  assert.equal(a.kills, 1)
  assert.equal(m.privateState(b).by, a.name)
  assert.deepEqual(events.filter(e => e.type === 'shot').map(e => [e.weapon, e.left, e.kill]),
    [['fists', true, false], ['fists', false, true]])
  assert.deepEqual(events.filter(e => e.type === 'feed').map(e => e.weapon), ['fists'])
})

test('Con armas enfundadas y el gatillo mantenido hacen falta cuatro golpes contra blindaje completo', () => {
  const { m, a, b, avanzar, recoger } = partida()
  recoger('rifle')
  m.action(a, { type: 'holster' })
  b.armor = ITEMS.plate.value
  b.plate = true
  const mantener = () => m.input(a, { yaw: 0, pitch: 0, forward: 0, right: 0, firing: true })
  for (const [hp, armor] of [[100, 30], [80, 0], [30, 0], [0, 0]]) {
    mantener()
    avanzar(275)
    mantener()
    avanzar(275)
    assert.deepEqual([b.hp, b.armor], [hp, armor])
  }
  assert.equal(a.weapons[0].mag, ITEMS.rifle.mag)
  assert.equal(a.kills, 1)
})

test('El cuchillo tiene funda propia, no se duplica ni reemplaza las armas al recogerlo o soltarlo', () => {
  const { m, a, recoger } = partida()
  recoger('pistol')
  recoger('rifle')
  recoger('knife')
  const inventory = () => m.privateState(a).weapons.map(w => w?.id)
  assert.deepEqual(inventory(), ['pistol', 'rifle', 'knife'])
  assert.equal(m.privateState(a).weapon, 'knife')
  assert.equal(m.privateState(a).gunSlot, 1)
  m.action(a, { type: 'reload' })
  assert.equal(a.reloadAt, 0)
  recoger('knife')
  assert.equal(m.listLoot().filter(l => l.item === 'knife').length, 1)
  recoger('smg')
  assert.deepEqual(inventory(), ['pistol', 'smg', 'knife'])
  assert.ok(m.listLoot().some(l => l.item === 'rifle'))
  m.action(a, { type: 'equip', slot: 2 })
  m.action(a, { type: 'drop', slot: 2 })
  assert.deepEqual(inventory(), ['pistol', 'smg'])
  assert.equal(m.privateState(a).weapon, 'smg')
})

test('La ejecución cercana ignora el blindaje, conserva la causa y envía el golpe para la repetición', () => {
  const { a, b, events, atacar, recoger } = partida()
  recoger('knife')
  b.z = a.z - 1.75
  b.armor = ITEMS.plate.value
  b.plate = true
  atacar()
  assert.ok(b.dead)
  assert.equal(b.fallHit.knife, true)
  assert.equal(a.kills, 1)
  const shot = events.find(e => e.type === 'shot')
  assert.ok(shot.hit && shot.kill)
  assert.equal(shot.weapon, 'knife')
  const death = events.find(e => e.type === 'feed')
  assert.deepEqual([death.weapon, death.killerId, death.victimId], ['knife', a.id, b.id])
})

test('El cuerpo a cuerpo exige alcance, orientación y paso libre y respeta equipo y reaparición', () => {
  for (const id of ['fists', 'knife']) {
    const { m, a, b, atacar, recoger } = partida()
    if (id === 'knife') recoger(id)
    function falla(yaw) {
      atacar(yaw)
      assert.equal(b.hp, 100)
      m.now += ITEMS[id].interval
    }
    b.z = a.z - ITEMS[id].range - .01
    falla()
    b.z = a.z - 1.12
    falla(Math.PI)
    b.shieldUntil = m.now + 1
    falla()
    a.team = b.team = 'red'
    falla()
    a.team = b.team = null
    // La fachada del Ayuntamiento cruza esta línea en z = -895,94.
    a.z = -895.4
    b.z = -896.5
    falla()
    a.z = -875
    b.z = -876.1
    atacar()
    assert.ok(b.hp < 100)
  }
})
