import assert from 'node:assert/strict'
import test from 'node:test'
import { Match } from '../dist/match.mjs'
import { publicMissions, soloMissionKinds } from '../server/wineProgress.js'

const user = { id: 'a'.repeat(24), name: 'Ana', huntUnlocked: true }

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
  const reward = { level: 2, runs: 1, first: true, elapsed: 230000, best: 230000, xp: 80, coins: 0 }
  confirm({ coins: 25, day: 1, amount: 0, reward })
  await m.publicCoins.flush()
  assert.ok(m.privateState(current).poachingUnlocked)
  assert.equal(current.level, 2)
  assert.deepEqual(results[1], { id: user.id, kind: 'poaching', ...reward })
})
