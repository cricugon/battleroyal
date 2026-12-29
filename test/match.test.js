import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../dist/match.mjs'
import { CAPACITY, ITEMS, MAX_PLAYERS, RESPAWN, SHIELD } from '../shared/catalog.js'
import { BOUNDS, inBounds } from '../shared/perimeter.js'

// El reloj lo controla la prueba. Se conserva la geometría real del servidor,
// pero se sustituyen el reparto aleatorio y los puntos de aparición por una
// escena repetible en la Plaza Mayor, con el Ayuntamiento al norte.
function partida(n = 1) {
  const events = [], records = []
  const m = new Match({
    now: 1_000_000, crowd: false,
    emit: (type, data) => events.push({ type, ...data }),
    record: (...args) => records.push(args)
  })
  m.loot.clear()
  m.spawns = [m.spawns[0]]
  const players = Array.from({ length: n }, (_, i) =>
    m.join({ id: String(i), name: 'Jugador' + i }))
  const [a, b, c] = players
  if (b) b.z = -884
  if (c) c.z = -891
  const avanzar = ms => m.step(0, m.now + ms)
  avanzar(0)
  return { m, a, b, c, events, records, avanzar }
}

function colocar(m, p, item, count = 1, mag = ITEMS[item].mag ?? 0, base = false) {
  m.addLoot(p, item, count, mag, base)
  return m.listLoot().find(l => l.item === item && l.x === p.x && l.z === p.z).id
}

function recoger(m, p, ...args) {
  const id = colocar(m, p, ...args)
  m.action(p, { type: 'pickup', id })
  return id
}

function disparar(m, a, b, height = 1.15) {
  const x = b.x - a.x, z = b.z - a.z
  const pitch = Math.atan2(b.y + height - (a.y + 1.62), Math.hypot(x, z))
  m.action(a, { type: 'fire', yaw: Math.atan2(-x, -z), pitch })
}

function caminar(m, p, yaw, pasos) {
  for (let i = 0; i < pasos; i++) {
    m.input(p, { yaw, pitch: 0, forward: 1, right: 0, run: true })
    m.step(.05, m.now + 50)
    assert.ok(inBounds(p.x, p.z, .32))
  }
}

// Punto de partida a 76 cm del murete de Milagros, pasado el patio de la plaza.
const muro = { x: -78.11596, z: -794.16973, yaw: 1.22126 }
const aterrizaje = { x: -79.6286, z: -794.72109 }

test('El servidor decide el salto, muestra el apoyo a los demás y devuelve el control al aterrizar', () => {
  const { m, a } = partida()
  recoger(m, a, 'pistol')
  Object.assign(a, muro)
  m.step(0, m.now)
  assert.ok(!('vault' in m.publicState(a)))
  m.action(a, { type: 'jump', x: 123, z: 456, duration: 0 })
  const v = a.vault
  assert.ok(v && v.duration > .5 && v.duration < 1)
  assert.equal(m.publicState(a).vault, 0)
  assert.ok(!('crossing' in m.publicState(a)))
  assert.deepEqual(m.privateState(a).crossing, v)
  m.step(v.duration / 2, m.now + 388)
  const pose = m.publicState(a)
  assert.equal(pose.vault, .5)
  assert.equal(Math.abs(pose.gap), 0)
  assert.ok(pose.ledge < 0 && a.y > v.top)
  const mag = a.weapons[0].mag
  m.action(a, { type: 'fire', yaw: 0, pitch: 0 })
  m.input(a, { yaw: 0, pitch: 0, forward: 1, right: 1, firing: true })
  m.action(a, { type: 'jump' })
  assert.equal(a.weapons[0].mag, mag)
  assert.equal(a.vault, v)
  m.step(.45, m.now + 450)
  assert.ok(Math.hypot(a.x - aterrizaje.x, a.z - aterrizaje.z) < .01)
  assert.equal(a.y, v.to)
  assert.equal(a.jump, 0)
  assert.equal(a.vault, null)
  assert.ok(!('crossing' in m.privateState(a)))
  m.action(a, { type: 'fire', yaw: 0, pitch: 0 })
  assert.equal(a.weapons[0].mag, mag - 1)
})

test('Se puede saltar en ambos sentidos por muretes, muros, malla y verjas incluso en pendiente', () => {
  const { m, a } = partida()
  for (const [x, z, yaw] of [
    [102.67, -830.17, -1.353], // Portón bajo del patio de Mayor 31
    [44.5, -1020.46, -3.1195], // Extremo libre del chaflán de Huertas
    [105.70914, -1116.06266, -2.41333], [105.2563, -863.2045, 1.3863],
    [-157.21159, -878.3067, .218]
  ]) {
    Object.assign(a, { x, z, yaw })
    for (let side = 0; side < 2; side++) {
      m.action(a, { type: 'jump' })
      assert.ok(a.vault, 'Cruce en ' + x + ', ' + z)
      const { top, from, to } = a.vault
      assert.ok(top - Math.min(from, to) <= 1.829)
      for (let i = 0; i < 20; i++) m.step(.05, m.now + 50)
      assert.equal(a.vault, null)
      assert.equal(a.jump, 0)
      assert.ok(side ? Math.hypot(a.x - x, a.z - z) < .15 : Math.hypot(a.x - x, a.z - z) > 1)
      a.yaw += Math.PI
    }
  }
})

test('Lejos, de lado, ante obstáculos altos o con la caída bloqueada se conserva el salto normal', () => {
  const { m, a } = partida()
  for (const [x, z, yaw] of [
    [muro.x, muro.z, muro.yaw + Math.PI / 2], [muro.x, muro.z, muro.yaw + Math.PI],
    [-55.95, -852.33, -2.09], [-54.4966, -851.2676, -5.1945], // Milagros, ambos lados de la tapia
    [60.26, -910.71, .785], [65.85, -905.12, -.828], // Fondo y lateral de Veracruz
    [149.23, -886.9, Math.PI / 2], // La Fragua
    [186.57, -818.04, -2.24], [182.57, -813.47, 2.43], // Portón y vuelta de Cubillico
    [77.7941, -860.7713, -5.558], // La esquina de Mayor 27 tiene una tapia de más de dos metros
    [muro.x + .7, muro.z + .36, muro.yaw],
    [-10.5041, -918.7929, -2.7513], // Muro de más de dos metros
    [46.4382, -1020.4798, -3.1195], // Contenedores detrás del murete de Huertas
    [63.4494, -1034.1189, -2.3779], // Tapia blanca alta frente al número 1
    [-91.1213, -995.1101, -2.5139], // Seto sobre el cerramiento
    [67.0087, -946.1142, -5.4765], // Portón ciego
    [179.5596, -851.4069, -.2668] // Sin espacio libre detrás
  ]) {
    Object.assign(a, { x, z, yaw })
    m.action(a, { type: 'jump', vault: true })
    assert.equal(a.vault, null)
    assert.ok(a.vy > 0)
    m.step(.18, m.now + 180)
    assert.ok(a.jump > 0)
    m.step(.5, m.now + 500)
    assert.equal(a.jump, 0)
    assert.equal(a.x, x)
    assert.equal(a.z, z)
  }
})

test('No se puede atravesar a otro jugador ni iniciar el apoyo en el aire o al caminar', () => {
  const { m, a, b } = partida(2)
  Object.assign(a, muro)
  Object.assign(b, aterrizaje)
  m.action(a, { type: 'jump' })
  assert.equal(a.vault, null)
  b.z -= 5
  m.step(.15, m.now + 150)
  m.action(a, { type: 'jump' })
  assert.equal(a.vault, null)
  m.step(.6, m.now + 600)
  caminar(m, a, muro.yaw, 3)
  assert.ok(Math.hypot(a.x - muro.x, a.z - muro.z) < .45)
  assert.equal(a.vault, null)
  m.action(a, { type: 'jump' })
  assert.ok(a.vault)
})

test('La eliminación interrumpe el apoyo sin dejar al jugador suspendido ni alterar su reaparición', () => {
  const { m, a, b, avanzar } = partida(2)
  avanzar(SHIELD + 1)
  Object.assign(a, muro)
  m.action(a, { type: 'jump' })
  m.step(.2, m.now + 200)
  assert.ok(a.vault && a.jump > 0)
  m.damage(a, b, 'sniper')
  assert.ok(a.dead)
  assert.equal(a.vault, null)
  assert.equal(a.jump, 0)
  assert.ok(Math.hypot(a.x - muro.x, a.z - muro.z) < .01)
  avanzar(RESPAWN)
  assert.ok(!a.dead && !a.vault && !a.jump)
})

test('Una sola conexión por usuario, límite de sala y reconexión breve', () => {
  const { m, a, avanzar } = partida(MAX_PLAYERS)
  const user = { id: a.id, name: a.name }
  assert.throws(() => m.join(user))
  assert.throws(() => m.join({ id: 'otro', name: 'Otro' }))
  recoger(m, a, 'pistol')
  m.disconnect(a)
  assert.equal(m.online.length, MAX_PLAYERS - 1)
  avanzar(1000)
  assert.equal(m.join(user), a)
  assert.equal(m.privateState(a).weapon, 'pistol')
  m.disconnect(a)
  avanzar(26_000)
  assert.ok(!m.players.has(a.id))
  assert.equal(m.listLoot().filter(l => l.item === 'pistol').length, 0)
  const reconnected = m.join(user)
  assert.equal(m.privateState(reconnected).weapon, 'pistol')
  m.leave(reconnected, true)
  assert.equal(m.listLoot().filter(l => l.item === 'pistol').length, 1)
  assert.equal(m.privateState(m.join(user)).weapon, null)
})

test('El perfil conserva su historial durante la reconexión y reinicia solo la partida al salir', () => {
  const { m, avanzar } = partida(0)
  const user = { id: 'a', name: 'Alba', kills: 12, deaths: 4, memberSince: '2025-03' }
  const p = m.join(user, 'mobile')
  const joinedAt = m.now
  const version = m.rosterVersion
  caminar(m, p, 0, 3)
  assert.equal(m.rosterVersion, version)
  assert.equal('device' in m.publicState(p), false)
  assert.equal('memberSince' in m.publicState(p), false)
  const expected = {
    id: 'a', name: 'Alba', device: 'mobile', joinedAt, memberSince: '2025-03',
    level: 1, kills: 0, deaths: 0, totalKills: 12, totalDeaths: 4
  }
  assert.deepEqual(m.roster().players, [expected])
  m.disconnect(p)
  assert.deepEqual(m.roster().players, [])
  avanzar(4000)
  assert.equal(m.join(user, 'pc'), p)
  assert.deepEqual(m.roster().players, [{ ...expected, device: 'pc' }])
  m.leave(p)
  assert.deepEqual(m.roster().players, [])
  avanzar(500)
  m.join({ ...user, kills: 14 }, 'mobile')
  assert.deepEqual(m.roster().players, [{ ...expected, joinedAt: m.now, totalKills: 14 }])
})

test('La repetición recibe el indicador de la mira solo durante el apuntado', () => {
  const { m, a } = partida()
  recoger(m, a, 'sniper')
  assert.ok(!('aim' in m.publicState(a)))
  m.input(a, { right: 0, forward: 0, yaw: 0, pitch: 0, aim: true })
  assert.equal(m.publicState(a).aim, 1)
  assert.ok(!('input' in m.publicState(a)))
  a.reloadAt = m.now + 500
  assert.ok(!('aim' in m.publicState(a)))
})

test('Un objeto no se recoge a distancia ni dos veces entre jugadores', () => {
  const { m, a, b, avanzar } = partida(2)
  const id = colocar(m, a, 'sniper')
  const take = { type: 'pickup', id }
  m.action(b, take)
  assert.equal(m.privateState(b).weapon, null)
  assert.equal(m.listLoot().length, 1)
  b.z = a.z - 1
  avanzar(0)
  m.action(a, take)
  m.action(b, take)
  assert.equal(m.privateState(a).weapon, 'sniper')
  assert.equal(m.privateState(b).weapon, null)
  assert.equal(m.listLoot().length, 0)
  assert.ok(!('bag' in m.publicState(a)))
  assert.ok(!('weapons' in m.publicState(a)))
})

test('La mochila limita el peso y deja el sobrante hasta que se recoge', () => {
  const { m, a, avanzar } = partida()
  const max = Math.floor(CAPACITY / ITEMS.medkit.weight)
  const id = recoger(m, a, 'medkit', max + 1, 0, true)
  assert.equal(a.bag.medkit, max)
  assert.equal(m.listLoot()[0].count, 1)
  assert.ok(m.privateState(a).weight <= CAPACITY)
  recoger(m, a, 'plate')
  assert.equal(a.bag.plate, undefined)
  m.action(a, { type: 'drop', item: 'medkit' })
  m.action(a, { type: 'pickup', id })
  assert.equal(a.bag.medkit, max)
  assert.ok(!m.listLoot().some(l => l.id === id))
  avanzar(29_999)
  assert.ok(!m.listLoot().some(l => l.id === id))
  avanzar(1)
  assert.equal(m.listLoot().find(l => l.id === id).count, max + 1)
  avanzar(120_000)
  assert.deepEqual(m.listLoot().map(l => l.id), [id])
})

test('Dos ranuras de armas, cambio, funda y descarte sin duplicar cartuchos', () => {
  const { m, a, events } = partida()
  recoger(m, a, 'pistol', 1, 4)
  recoger(m, a, 'marksman')
  const id = colocar(m, a, 'smg')
  assert.equal(m.privateState(a).weapon, 'marksman')
  m.action(a, { type: 'equip', slot: 0 })
  assert.equal(m.privateState(a).weapon, 'pistol')
  m.action(a, { type: 'holster' })
  m.action(a, { type: 'fire', yaw: 0, pitch: 0 })
  assert.equal(m.privateState(a).weapon, null)
  assert.deepEqual(events.filter(e => e.type === 'shot').map(e => e.weapon), ['fists'])
  assert.equal(a.weapons[0].mag, 4)
  m.action(a, { type: 'drop', slot: 0 })
  assert.equal(m.listLoot().find(l => l.item === 'pistol').mag, 4)
  m.action(a, { type: 'pickup', id })
  assert.equal(m.privateState(a).weapon, 'smg')
  assert.deepEqual(a.weapons.map(w => w.id), ['smg', 'marksman'])
})

test('La tercera arma sustituye la seleccionada y deja su cargador en el suelo sin gastar la reserva', () => {
  const { m, a, avanzar } = partida()
  a.equippedSkins = { rifle: 'rifle-gold' }
  recoger(m, a, 'pistol', 1, 4)
  recoger(m, a, 'smg', 1, 9)
  recoger(m, a, 'light', 18)
  m.action(a, { type: 'equip', slot: 0 })
  m.action(a, { type: 'reload' })
  assert.ok(a.reloadAt)
  const id = colocar(m, { ...a, z: a.z - 1 }, 'rifle', 1, 13, true)
  m.action(a, { type: 'pickup', id })
  assert.deepEqual(a.weapons, [{ id: 'rifle', mag: 13 }, { id: 'smg', mag: 9 }])
  assert.equal(a.slot, 0)
  assert.equal(m.publicState(a).weaponSkin, 'rifle-gold')
  assert.equal(a.reloadAt, 0)
  avanzar(ITEMS.pistol.reload)
  assert.equal(a.bag.light, 18)
  assert.equal(m.listLoot().length, 1)
  const [pistol] = m.listLoot()
  assert.equal(pistol.item, 'pistol')
  assert.equal(pistol.z, a.z - 1)
  assert.equal(pistol.mag, 4)
  m.action(a, { type: 'equip', slot: 1 })
  m.action(a, { type: 'holster' })
  m.action(a, { type: 'pickup', id: pistol.id })
  assert.equal(a.slot, 1)
  assert.equal(m.privateState(a).weapon, 'pistol')
  assert.deepEqual(a.weapons, [{ id: 'rifle', mag: 13 }, { id: 'pistol', mag: 4 }])
  assert.deepEqual(m.listLoot().map(l => [l.item, l.mag]), [['smg', 9]])
  avanzar(43000)
  assert.equal(m.listLoot().find(l => l.id === id).mag, 13)
})

test('La mochila descuenta el arma que se suelta y conserva ambas si el cambio supera el límite', () => {
  const { m, a } = partida()
  recoger(m, a, 'pistol')
  recoger(m, a, 'rifle', 1, 6)
  recoger(m, a, 'medkit', 10)
  assert.equal(m.privateState(a).weight, 15.8)
  const id = recoger(m, a, 'marksman')
  assert.deepEqual(m.listLoot().map(l => l.id), [id])
  assert.equal(m.privateState(a).weapon, 'rifle')
  recoger(m, a, 'shotgun')
  assert.equal(m.privateState(a).weight, 15.35)
  assert.equal(m.privateState(a).weapon, 'shotgun')
  assert.deepEqual(m.listLoot().map(l => [l.item, l.mag]), [['marksman', ITEMS.marksman.mag], ['rifle', 6]])
})

test('El acceso rápido elige el mejor blindaje de la mochila y nunca malgasta una pieza', () => {
  const { m, a, avanzar } = partida()
  const equipar = () => m.action(a, { type: 'armor', item: 'vest' })
  equipar()
  assert.equal(a.armor, 0)
  recoger(m, a, 'vest', 2)
  recoger(m, a, 'plate', 2)
  equipar()
  assert.equal(a.armor, ITEMS.plate.value)
  assert.ok(a.plate)
  assert.deepEqual(a.bag, { vest: 2, plate: 1 })
  avanzar(500)
  equipar()
  assert.equal(a.bag.plate, 1)
  a.armor = 33
  equipar()
  assert.equal(a.armor, ITEMS.plate.value)
  assert.deepEqual(a.bag, { vest: 2 })
  avanzar(500)
  equipar()
  assert.equal(a.bag.vest, 2)
  a.armor = 30
  equipar()
  assert.equal(a.armor, ITEMS.vest.value)
  assert.equal(a.plate, false)
  assert.equal(a.bag.vest, 1)
})

test('La recarga exige munición compatible, respeta el tiempo y se puede cancelar', () => {
  const { m, a, avanzar } = partida()
  recoger(m, a, 'pistol', 1, 7)
  recoger(m, a, 'heavy', 12)
  const reload = { type: 'reload' }
  m.action(a, reload)
  assert.equal(m.privateState(a).reload, 0)
  recoger(m, a, 'light', 3)
  m.action(a, reload)
  avanzar(ITEMS.pistol.reload - 1)
  m.action(a, { type: 'fire', yaw: 0, pitch: 0 })
  assert.equal(a.weapons[0].mag, 7)
  assert.equal(a.bag.light, 3)
  m.action(a, { type: 'holster' })
  avanzar(1)
  assert.equal(a.weapons[0].mag, 7)
  m.action(a, { type: 'holster' })
  m.action(a, reload)
  avanzar(ITEMS.pistol.reload)
  assert.equal(a.weapons[0].mag, 10)
  assert.deepEqual(a.bag, { heavy: 12 })
  recoger(m, a, 'light', 30)
  m.action(a, reload)
  avanzar(ITEMS.pistol.reload)
  assert.equal(a.weapons[0].mag, ITEMS.pistol.mag)
  assert.equal(a.bag.light, 28)
})

test('Mantener el disparo solo repite las automáticas y respeta su cadencia', () => {
  const { m, a, avanzar, events } = partida()
  const input = { yaw: 0, pitch: 0, right: 0, forward: 0, firing: true }
  recoger(m, a, 'pistol')
  m.input(a, input)
  avanzar(100)
  assert.equal(a.weapons[0].mag, ITEMS.pistol.mag)
  recoger(m, a, 'rifle', 1, 2)
  avanzar(1)
  assert.equal(a.weapons[1].mag, 1)
  avanzar(ITEMS.rifle.interval - 1)
  assert.equal(a.weapons[1].mag, 1)
  avanzar(1)
  assert.equal(a.weapons[1].mag, 0)
  avanzar(ITEMS.rifle.interval)
  assert.equal(events.filter(e => e.type === 'shot').length, 2)
})

test('La protección inicial caduca y se pierde al disparar', () => {
  const { m, a, b, avanzar } = partida(2)
  recoger(m, a, 'pistol')
  disparar(m, a, b)
  assert.equal(b.hp, 100)
  assert.equal(m.publicState(a).shield, 0)
  assert.equal(m.publicState(b).shield, SHIELD)
  avanzar(SHIELD)
  disparar(m, a, b)
  assert.equal(b.hp, 100 - ITEMS.pistol.damage)
  avanzar(ITEMS.pistol.interval)
  disparar(m, a, b, 1.62)
  assert.equal(b.dead, true)
})

test('Un impacto mata solo al primero, deja su botín y reaparece sin equipo', () => {
  const { m, a, b, c, avanzar, events, records } = partida(3)
  recoger(m, a, 'pistol')
  recoger(m, b, 'sniper', 1, 2)
  recoger(m, b, 'precision', 9)
  recoger(m, b, 'medkit')
  avanzar(SHIELD)
  m.action(b, { type: 'reload' })
  disparar(m, a, c, 1.62)
  disparar(m, a, c, 1.62)
  assert.ok(b.dead)
  assert.equal(b.hp, 0)
  assert.equal(c.hp, 100)
  assert.equal(a.weapons[0].mag, ITEMS.pistol.mag - 1)
  assert.equal(events.filter(e => e.type === 'shot').length, 1)
  assert.equal(a.kills, 1)
  assert.equal(b.deaths, 1)
  assert.deepEqual(records, [[b.id, 0, 1], [a.id, 1, 0]])
  assert.equal(m.privateState(b).respawn, RESPAWN)
  const loot = m.listLoot()
  assert.equal(loot.length, 3)
  assert.equal(loot.find(l => l.item === 'sniper').mag, 2)
  assert.equal(loot.find(l => l.item === 'precision').count, 9)
  m.action(b, { type: 'pickup', id: loot[0].id })
  assert.equal(m.listLoot().length, 3)
  avanzar(RESPAWN - 1)
  assert.ok(b.dead)
  avanzar(1)
  const next = m.privateState(b)
  assert.ok(!next.dead)
  assert.equal(next.hp, 100)
  assert.equal(next.life, 2)
  assert.equal(next.armor, 0)
  assert.equal(next.reload, 0)
  assert.equal(next.shield, SHIELD)
  assert.deepEqual(next.bag, {})
  assert.deepEqual(next.weapons, [null, null])
  assert.equal(next.weight, 0)
})

for (const armor of ['vest', 'plate']) {
  test('Blindaje y curación tras un disparo de escopeta con ' + ITEMS[armor].name, () => {
    const { m, a, b, avanzar } = partida(2)
    recoger(m, a, 'shotgun')
    recoger(m, b, armor)
    recoger(m, b, 'bandage')
    recoger(m, b, 'medkit')
    const use = item => m.action(b, { type: 'use', item })
    use('medkit')
    assert.equal(b.bag.medkit, 1)
    const weight = m.privateState(b).weight
    use(armor)
    assert.equal(m.privateState(b).weight, weight)
    avanzar(SHIELD)
    disparar(m, a, b)
    const hp = 100 + ITEMS[armor].value - ITEMS.shotgun.damage * ITEMS.shotgun.pellets
    assert.equal(b.hp, hp)
    assert.equal(b.armor, 0)
    assert.ok(!b.dead)
    use('bandage')
    assert.equal(b.hp, Math.min(100, hp + ITEMS.bandage.value))
    avanzar(500)
    use('medkit')
    assert.equal(b.hp, 100)
    assert.equal(b.bag.medkit ?? 0, 0)
    avanzar(ITEMS.shotgun.interval)
    disparar(m, a, b)
    assert.ok(b.dead)
  })
}

test('Ni un disparo de precisión ni un jugador atraviesan el Ayuntamiento', () => {
  const { m, a, b, avanzar, events } = partida(2)
  b.z = -910
  recoger(m, a, 'sniper')
  avanzar(SHIELD)
  disparar(m, a, b)
  assert.equal(b.hp, 100)
  const shot = events.find(e => e.type === 'shot')
  assert.ok(!shot.hit)
  assert.ok(shot.endZ > -898 && shot.endZ < -894)
  caminar(m, a, 0, 100)
  assert.ok(a.z > shot.endZ && a.z < -894)
})

test('Las coordenadas del cliente no teletransportan al jugador fuera del límite', () => {
  const { m, a, avanzar } = partida()
  const [[x, z], [u, v]] = BOUNDS
  const len = Math.hypot(u - x, v - z)
  const nx = (v - z) / len, nz = (x - u) / len
  const cx = (x + u) / 2, cz = (z + v) / 2
  a.x = cx + nx * 2
  a.z = cz + nz * 2
  avanzar(0)
  m.input(a, { x: 9000, z: 9000, yaw: NaN, pitch: 0, right: 1, forward: 1 })
  avanzar(100)
  assert.equal(a.x, cx + nx * 2)
  assert.equal(a.z, cz + nz * 2)
  caminar(m, a, Math.atan2(nx, nz), 60)
  const distancia = (a.x - cx) * nx + (a.z - cz) * nz
  assert.ok(distancia >= .32 && distancia < .5)
})

test('El servidor limita los ejes, ignora el estado enviado y frena al perder la entrada', () => {
  const { m, a, avanzar } = partida()
  const inicial = { x: a.x, z: a.z }
  m.input(a, {
    x: 9000, z: 9000, hp: 500, armor: 9000, bag: { light: 999 },
    yaw: 0, pitch: 0, forward: 1000, right: -1000, run: true, firing: true
  })
  m.step(.05, m.now + 50)
  const recorrido = Math.hypot(a.x - inicial.x, a.z - inicial.z)
  assert.ok(recorrido > 0 && recorrido <= 7 * .05)
  assert.equal(a.hp, 100)
  assert.equal(a.armor, 0)
  assert.deepEqual(a.bag, {})
  avanzar(401)
  assert.equal(a.input.right, 0)
  assert.equal(a.input.forward, 0)
  assert.equal(a.input.firing, false)
})
