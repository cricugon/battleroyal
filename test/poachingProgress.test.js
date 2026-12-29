import assert from 'node:assert/strict'
import test from 'node:test'
import { Match } from '../dist/match.mjs'
import { huntHouse } from '../shared/montero.js'
import { needsVehicle } from '../shared/blessing.js'
import { publicMissions, soloMissionKinds } from '../server/wineProgress.js'

const user = { id: 'a'.repeat(24), name: 'Ana', huntUnlocked: true }

test('Doce puntas · al volver durante el guardado solo se reabre si falla la entrega', async () => {
  let confirm
  const m = new Match({
    crowd: false, publicRewards: { hunt: () => new Promise(resolve => { confirm = resolve }) }
  })
  const account = { ...user, huntUnlocked: false, huntEligible: true }
  const p = m.join(account)
  m.publicCoins.mission(p, 200000, 'hunt')
  m.leave(p)
  const current = Object.assign(m.join(account, 'mobile'), huntHouse)
  assert.ok(!m.privateState(current).huntEligible)
  m.action(current, { type: 'huntStart' })
  assert.ok(!m.huntMission.owner)
  confirm({ coins: 0, day: 1, amount: 0, reward: { error: 'locked' } })
  await m.publicCoins.flush()
  assert.ok(m.privateState(current).huntEligible && !current.huntUnlocked)
  m.action(current, { type: 'huntStart' })
  assert.equal(m.huntMission.owner, current)
  m.huntMission.release(current)
  assert.ok(!m.huntMission.owner)
  m.publicCoins.mission(current, 240000, 'hunt')
  confirm({ coins: 0, day: 1, amount: 0, reward: { error: 'completed' } })
  await m.publicCoins.flush()
  assert.ok(!m.privateState(current).huntEligible && current.huntUnlocked)
  Object.assign(current, huntHouse)
  m.action(current, { type: 'huntStart' })
  assert.ok(!m.huntMission.owner)
  m.action(current, { type: 'poachingStart' })
  assert.equal(m.huntMission.run.kind, 'poaching')
})

test('Ni un tiro más · el permiso es privado, solo de Todos contra todos y se recupera al volver', () => {
  assert.ok(publicMissions.includes('poaching') && !soloMissionKinds.includes('poaching'))
  const account = { ...user, poachingUnlocked: true }
  const m = new Match({ crowd: false })
  const p = m.join(account)
  assert.ok(m.privateState(p).poachingUnlocked)
  assert.ok(!m.publicState(p).poachingUnlocked)
  m.disconnect(p)
  delete p.poachingUnlocked
  assert.ok(m.privateState(m.join(account, 'mobile')).poachingUnlocked)
  const duel = new Match({ duel: true, crowd: false })
  assert.ok(!duel.privateState(duel.join(account, 'pc', 'red')).poachingUnlocked)
})

test('Ni un tiro más · el permiso se activa al confirmar la entrega, incluso si cambia la conexión', async () => {
  const results = []
  let confirm
  const m = new Match({
    crowd: false, publicRewards: { poaching: () => new Promise(resolve => { confirm = resolve }) },
    tell(id, event, result) { if (event === 'missionResult') results.push({ id, ...result }) }
  })
  const p = m.join(user)
  m.publicCoins.mission(p, 200000, 'poaching')
  confirm({ coins: 25, day: 1, amount: 0, reward: { error: 'locked' } })
  await m.publicCoins.flush()
  assert.ok(!m.privateState(p).poachingUnlocked && p.huntUnlocked)
  assert.equal(results[0].error, 'locked')
  m.publicCoins.mission(p, 230000, 'poaching')
  m.leave(p)
  const current = m.join(user, 'mobile')
  assert.ok(!m.privateState(current).poachingUnlocked)
  Object.assign(current, huntHouse)
  m.action(current, { type: 'poachingStart' })
  assert.ok(m.privateState(current).huntBusy && !m.huntMission.owner)
  const reward = { level: 2, runs: 1, first: true, elapsed: 230000, best: 230000, xp: 80, coins: 0 }
  confirm({ coins: 25, day: 1, amount: 0, reward })
  await m.publicCoins.flush()
  assert.ok(m.privateState(current).poachingUnlocked)
  assert.equal(current.level, 2)
  assert.deepEqual(results[1], { id: user.id, kind: 'poaching', ...reward })
  m.action(current, { type: 'poachingStart' })
  assert.ok(!m.huntMission.owner)
  assert.equal(m.publicCoins.mission(current, 190000, 'poaching', false, r => r.error), 'completed')
  m.action(current, { type: 'ambushStart' })
  assert.equal(m.huntMission.run.kind, 'ambush')
})

test('A la espera · el permiso es privado, exclusivo de la sala pública y exige la licencia anterior', () => {
  assert.ok(publicMissions.includes('ambush') && !soloMissionKinds.includes('ambush'))
  assert.ok(needsVehicle('ambushStart'))
  const account = { ...user, poachingUnlocked: true, ambushUnlocked: true }
  const m = new Match({ crowd: false })
  const p = m.join(account)
  assert.ok(m.privateState(p).ambushUnlocked)
  assert.ok(!m.publicState(p).ambushUnlocked)
  m.disconnect(p)
  delete p.ambushUnlocked
  assert.ok(m.privateState(m.join(account, 'mobile')).ambushUnlocked)
  const noLicense = m.join({ ...account, id: 'b'.repeat(24), poachingUnlocked: false })
  assert.ok(!m.privateState(noLicense).ambushUnlocked)
  const duel = new Match({ duel: true, crowd: false })
  assert.ok(!duel.privateState(duel.join(account, 'pc', 'red')).ambushUnlocked)
})

test('A la espera · bloquea otras salidas durante el guardado y confirma a quien ha vuelto a entrar', async () => {
  const results = []
  let confirm
  const m = new Match({
    crowd: false, publicRewards: { ambush: () => new Promise(resolve => { confirm = resolve }) },
    tell(id, event, result) { if (event === 'missionResult') results.push({ id, ...result }) }
  })
  const account = { ...user, poachingUnlocked: true, level: 1 }
  const p = m.join(account)
  const { publicCoins: coins } = m
  const attempt = (player, kind) => coins.mission(player, 200000, kind, false, r => r.error)
  assert.equal(attempt({ ...p, team: 'red' }, 'ambush'), 'locked')
  assert.equal(attempt({ ...p, bot: true }, 'ambush'), 'locked')
  assert.equal(attempt({ ...p, poachingUnlocked: false }, 'ambush'), 'locked')
  coins.mission(p, 200000, 'ambush')
  confirm({ coins: 25, day: 1, amount: 0, reward: { error: 'locked' } })
  await coins.flush()
  assert.ok(!coins.savingHunts.has(p.id) && !p.ambushUnlocked)
  coins.mission(p, 230000, 'ambush')
  m.leave(p)
  const current = Object.assign(m.join(account, 'mobile'), huntHouse)
  assert.ok(m.privateState(current).huntBusy && !current.ambushUnlocked)
  for (const kind of ['poaching', 'ambush']) {
    assert.equal(attempt(current, kind), 'locked')
    m.action(current, { type: kind + 'Start' })
    assert.ok(!m.huntMission.owner)
  }
  const reward = { level: 2, runs: 1, first: true, elapsed: 230000, best: 230000, xp: 80, coins: 0 }
  confirm({ coins: 25, day: 1, amount: 0, reward })
  await coins.flush()
  assert.ok(!coins.savingHunts.has(p.id) && m.privateState(current).ambushUnlocked)
  assert.equal(current.level, 2)
  assert.equal(attempt(current, 'ambush'), 'completed')
  assert.deepEqual(results[1], { id: user.id, kind: 'ambush', ...reward })
  m.action(current, { type: 'poachingStart' })
  assert.ok(!m.huntMission.owner)
  assert.equal(attempt(current, 'poaching'), 'completed')
})
