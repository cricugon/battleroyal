import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'
import express from 'express'
import { ObjectId } from 'mongodb'
import { createService } from '../dist/service.mjs'
import { setupAuth } from '../server/auth.js'
import { setupPanelStats } from '../server/panelStats.js'
import { mowingBestAt, setupPublicRewards } from '../server/publicRewards.js'
import { MAX_XP } from '../shared/levels.js'

const uri = process.env.MONGO_TEST_URI
const options = { skip: !uri && 'Requiere MongoDB de prueba.', timeout: 20000 }
const date = Date.parse('2026-12-20T14:00:00Z')

async function setup(t) {
  const svc = await createService({ uri, database: 'mission_history_' + randomUUID().replaceAll('-', '') })
  t.after(async () => {
    try { await svc.db.dropDatabase() } finally { await svc.close() }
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
    return { id: user.id, cookie: response.headers.get('set-cookie').split(';')[0] }
  }
  async function history(player, query = '') {
    const response = await fetch(url + '/api/history/missions' + query, {
      headers: { cookie: player?.cookie || '' }
    })
    assert.equal(response.status, player ? 200 : 401)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    return response.json()
  }
  return { register, history, db: svc.db, users: svc.db.collection('users'), match: svc.match, ...setupPublicRewards(svc.db) }
}

test('Guía de misiones · consulta privada de requisitos sin publicar las parcelas ni el recibo de reserva', options, async t => {
  const { register, history, users } = await setup(t)
  const p = await register('Consulta')
  const read = () => history(p, '?guide=1')
  const first = await read()
  assert.equal(first.missions.wine.runs, 0)
  assert.equal(first.missions.cordero.runs, 0)
  assert.equal(first.access.knowsVega, false)
  assert.equal(first.access.plot, false)
  assert.equal(first.access.sphinxAt, null)
  assert.equal(first.access.sphinxReady, false)
  const filter = { _id: new ObjectId(p.id) }
  const now = Date.now(), wait = 24 * 60 * 60 * 1000
  await users.updateOne(filter, { $set: {
    vegaPlots: ['V1'], navaOwned: ['N2'], boleaLots: [{ plot: 'B12' }],
    housingReservation: { flat: 'bajo A', at: now, mode: 'public', token: 'privado' }
  } })
  const next = await read()
  assert.deepEqual(next.access, {
    knowsVega: true, garden: true, field: true, plot: true, reserved: true,
    sphinxAt: now + wait, sphinxReady: false, sphinxPaid: false
  })
  assert.doesNotMatch(JSON.stringify(next), /privado|V1|N2|B12/)
  await users.updateOne(filter, { $set: { 'housingReservation.at': now - wait } })
  assert.equal((await read()).access.sphinxReady, true)
  await users.updateOne(filter, { $set: { sphinxPaid: true } })
  assert.equal((await read()).access.sphinxReady, false)
  assert.equal((await history(p)).access, undefined)
})

test('De piedra y madera · tras vender se conserva el historial y al volver a comprar se omite la visita', options, async t => {
  const { register, history, builder, users, db } = await setup(t)
  const p = await register('Casera')
  const auth = await setupAuth(express(), db)
  const login = () => auth.identify({ headers: { cookie: p.cookie } }, { forMatch: true })
  const filter = { _id: new ObjectId(p.id) }
  await users.updateOne(filter, { $set: { boleaLots: [{ plot: 'B03' }] } })
  assert.equal((await login()).builderDone, false)
  assert.equal((await setupPanelStats(db).detail(p.id)).missions.public.builder.eligible, true)
  await builder(p.id, date, randomUUID(), 78000, 'B03')
  await users.updateOne(filter, { $unset: { boleaLots: 1 } })
  const saved = (await history(p)).missions.builder
  assert.deepEqual([saved.runs, saved.best, saved.bestAt], [1, 78000, date])
  assert.deepEqual(saved.recent, [{ at: date, elapsed: 78000, coins: 0, xp: 80 }])
  await users.updateOne(filter, { $set: { boleaLots: [{ plot: 'B16' }] } })
  const next = await login()
  assert.equal(next.homePlot, 'B16')
  assert.equal(next.builderDone, true)
  assert.equal((await setupPanelStats(db).detail(p.id)).missions.public.builder.eligible, false)
})

test('Jules · desbloqueo persistente, un solo cobro y conservación de viajes antiguos', options, async t => {
  const { register, history, nava, navaCompleted, db, users } = await setup(t)
  const p = await register('Secano')
  const auth = await setupAuth(express(), db)
  const login = () => auth.identify({ headers: { cookie: p.cookie } }, { forMatch: true })
  assert.equal((await login()).vegaVisited, false)
  assert.equal((await nava(p.id, date, randomUUID(), 100000)).reward.error, 'locked')
  await users.updateOne({ _id: new ObjectId(p.id) }, { $set: { vegaVisited: true } })
  assert.equal((await login()).navaUnlocked, false)
  assert.equal(await navaCompleted(p.id), false)
  const tokens = [randomUUID(), randomUUID()]
  const attempts = await Promise.all(tokens.map(token => nava(p.id, date, token, 224000)))
  const i = attempts.findIndex(r => r.reward.xp === 80)
  assert.notEqual(i, -1)
  const first = attempts[i]
  assert.equal(attempts[1 - i].reward.error, 'completed')
  assert.equal(first.reward.xp, 80)
  assert.equal(first.reward.coins, 20)
  assert.equal((await login()).navaUnlocked, true)
  assert.equal((await setupPanelStats(db).detail(p.id)).missions.public.nava.eligible, false)
  const retry = await nava(p.id, date + 1, tokens[i], 224000)
  assert.deepEqual(retry.reward, first.reward)
  assert.equal(retry.amount, 0)
  const last = await nava(p.id, date + 230000, randomUUID(), 135000)
  assert.equal(last.reward.error, 'completed')
  assert.equal(last.coins, 20)
  const { runs, best, bestAt, recent } = (await history(p)).missions.nava
  assert.deepEqual([runs, best, bestAt, recent.length], [1, 224000, date, 1])
  await users.updateOne({ _id: new ObjectId(p.id) }, { $set: { 'missions.nava.runs': 3 } })
  assert.equal((await nava(p.id, date + 320000, randomUUID(), 90000)).reward.error, 'completed')
  assert.equal((await history(p)).missions.nava.runs, 3)
  assert.equal(await navaCompleted(p.id), true)
})

test('El negocio del sedal · una sola lección aunque lleguen dos cierres a la vez', options, async t => {
  const { register, history, fishing, users } = await setup(t)
  const p = await register('Pescadora')
  const runs = await Promise.all([0, 1].map(() => fishing(p.id, date, randomUUID(), 175000)))
  assert.equal(runs.filter(r => r.reward.error === 'completed').length, 1)
  const { missions } = await history(p)
  assert.equal(missions.fishing.runs, 1)
  assert.equal(missions.fishing.recent.length, 1)
  const saved = await users.findOne({ _id: new ObjectId(p.id) })
  assert.equal(saved.xp, 80)
  assert.equal(saved.coins, 0)
  assert.ok(!saved.housingReservation)
})

test('El rey del río · requiere la carpa y registra un solo final aunque lleguen dos a la vez', options, async t => {
  const { register, history, fishing, crayfish, users } = await setup(t)
  const p = await register('Cangrejero')
  assert.equal((await crayfish(p.id, date, randomUUID(), 110000)).reward.error, 'locked')
  await fishing(p.id, date, randomUUID(), 175000)
  const tokens = [randomUUID(), randomUUID()]
  const results = await Promise.all(tokens.map(token => crayfish(p.id, date + 110000, token, 110000)))
  const first = results.findIndex(r => r.reward.xp === 80)
  assert.notEqual(first, -1)
  assert.equal(results[1 - first].reward.error, 'completed')
  const retried = await crayfish(p.id, date + 110001, tokens[first], 110000)
  assert.deepEqual(retried.reward, results[first].reward)
  assert.equal((await crayfish(p.id, date + 210000, randomUUID(), 100000)).reward.error, 'completed')
  const { missions } = await history(p)
  assert.equal(missions.crayfish.runs, 1)
  assert.equal(missions.crayfish.best, 110000)
  assert.equal(missions.crayfish.recent.length, 1)
  const saved = await users.findOne({ _id: new ObjectId(p.id) })
  assert.equal(saved.xp, 160)
  assert.equal(saved.coins, 0)
  await users.updateOne({ _id: saved._id }, { $set: { 'missions.crayfish.runs': 3 } })
  assert.equal((await crayfish(p.id, date + 310000, randomUUID(), 90000)).reward.error, 'completed')
  assert.equal((await history(p)).missions.crayfish.runs, 3)
})

test('Más madera · exige las aves, acepta un solo final simultáneo y conserva los tiempos anteriores', options, async t => {
  const { register, history, fishing, crayfish, birds, wood, db, users } = await setup(t)
  const p = await register('Alamo')
  const query = { _id: new ObjectId(p.id) }
  const auth = await setupAuth(express(), db)
  const login = () => auth.identify({ headers: { cookie: p.cookie } }, { forMatch: true })
  const panel = setupPanelStats(db)
  const stats = async () => (await panel.detail(p.id)).missions.public.wood
  await fishing(p.id, date, randomUUID(), 50000)
  await crayfish(p.id, date + 120000, randomUUID(), 110000)
  assert.equal((await wood(p.id, date + 180000, randomUUID(), 50000)).reward.error, 'locked')
  assert.equal((await stats()).eligible, false)
  await birds(p.id, date + 240000, randomUUID(), 78000)
  // La mesa se obtiene antes de aparcar de vuelta. Tenerla aún no acredita la entrega.
  const stock = { logs: 12, bench: true, rack: 1, shed: 0, rev: 33 }
  await users.updateOne(query, { $set: { wood: stock } })
  assert.equal((await login()).woodDone, false)
  assert.equal((await stats()).eligible, true)
  const tokens = [randomUUID(), randomUUID()]
  const results = await Promise.all(tokens.map(token => wood(p.id, date + 420000, token, 151000)))
  const first = results.findIndex(r => r.reward.first)
  assert.notEqual(first, -1)
  assert.equal(results[first].reward.xp, 80)
  assert.equal(results[1 - first].reward.error, 'completed')
  assert.deepEqual((await wood(p.id, date + 420001, tokens[first], 151000)).reward, results[first].reward)
  assert.equal((await wood(p.id, date + 600000, randomUUID(), 148000)).reward.error, 'completed')
  const expected = { runs: 1, best: 151000, bestAt: date + 420000, recent: [
    { at: date + 420000, elapsed: 151000, coins: 0, xp: 80 }
  ] }
  assert.deepEqual((await history(p)).missions.wood, expected)
  assert.deepEqual(await stats(), { ...expected, eligible: false })
  const saved = await users.findOne(query)
  assert.equal(saved.xp, 320)
  assert.equal(saved.coins, 0)
  assert.deepEqual(saved.wood, stock)
  assert.equal((await login()).woodDone, true)
  // Una cuenta de la primera versión puede conservar más de un tiempo.
  const previous = { runs: 2, best: 148000, bestAt: date + 600000 }
  const recent = [{ at: previous.bestAt, elapsed: previous.best, coins: 0, xp: 0 }, ...expected.recent]
  const receipts = recent.map(({ at, ...reward }) => ({ token: randomUUID(), at, reward })).reverse()
  await users.updateOne(query, { $set: { 'missions.wood': { ...previous, receipts } } })
  assert.equal((await wood(p.id, date + 800000, randomUUID(), 140000)).reward.error, 'completed')
  assert.deepEqual((await history(p)).missions.wood, { ...previous, recent })
  assert.deepEqual(await stats(), { ...previous, recent, eligible: false })
  assert.equal((await login()).woodDone, true)
})

test('Más vale pájaro en mano · exige el río, cierra la lección y conserva los tiempos antiguos en ficha y panel', options, async t => {
  const { register, history, fishing, crayfish, birds, db, users } = await setup(t)
  const p = await register('Jilguero')
  const panel = setupPanelStats(db)
  const stats = async () => (await panel.detail(p.id)).missions.public.birds
  await fishing(p.id, date, randomUUID(), 50000)
  assert.equal((await birds(p.id, date, randomUUID(), 78000)).reward.error, 'locked')
  assert.equal((await stats()).eligible, false)
  assert.equal((await history(p)).missions.birds, undefined)
  await crayfish(p.id, date + 120000, randomUUID(), 110000)
  assert.equal((await stats()).eligible, true)
  const token = randomUUID()
  const first = await birds(p.id, date + 240000, token, 78000)
  assert.equal(first.reward.xp, 80)
  assert.equal(first.coins, 0)
  assert.deepEqual((await birds(p.id, date + 240001, token, 78000)).reward, first.reward)
  assert.equal((await birds(p.id, date + 360000, randomUUID(), 60000)).reward.error, 'completed')
  const expected = { runs: 1, best: 78000, bestAt: date + 240000, recent: [
    { at: date + 240000, elapsed: 78000, coins: 0, xp: 80 }
  ] }
  assert.deepEqual((await history(p)).missions.birds, expected)
  assert.deepEqual(await stats(), { ...expected, eligible: false })
  // Antes de cerrar la lección tras la primera entrega se podían guardar varios tiempos.
  const previous = { runs: 2, best: 60000, bestAt: date + 360000 }
  const recent = [{ at: previous.bestAt, elapsed: previous.best, coins: 0, xp: 0 }, ...expected.recent]
  const receipts = recent.map(({ at, ...reward }) => ({ token: randomUUID(), at, reward })).reverse()
  await users.updateOne({ _id: new ObjectId(p.id) }, { $set: { 'missions.birds': { ...previous, receipts } } })
  assert.equal((await birds(p.id, date + 480000, randomUUID(), 50000)).reward.error, 'completed')
  assert.deepEqual((await history(p)).missions.birds, { ...previous, recent })
  assert.deepEqual(await stats(), { ...previous, recent, eligible: false })
})

const beforeHunt = ['mowing', 'forage', 'housing', 'fiesta', 'wine', 'cordero', 'harina']
const completed = Object.fromEntries(beforeHunt.map(kind => ['missions.' + kind + '.runs', 1]))

test('Doce puntas · cada una de las siete entregas es necesaria para registrar el tutorial', options, async t => {
  const { register, users, hunt } = await setup(t)
  const p = await register('Sinlicencia')
  const query = { _id: new ObjectId(p.id) }
  for (const kind of beforeHunt) {
    await users.updateOne(query, { $set: { ...completed, ['missions.' + kind + '.runs']: 0 } })
    const result = await hunt(p.id, date, randomUUID(), 120000)
    assert.equal(result.reward.error, 'locked', kind)
    assert.ok(!result.huntEligible)
  }
  const saved = await users.findOne(query)
  assert.ok(!saved.missions.hunt && !saved.xp)
})

test('Doce puntas · rechazar el piso cuenta y la séptima misión abre el encargo en la misma sala', options, async t => {
  const { register, match, mowing, forage, housing, fiesta, wine, harina } = await setup(t)
  const user = await register('Siete')
  const run = mission => mission(user.id, date, randomUUID(), 150000)
  await run(mowing)
  await run(forage)
  await housing(user.id, date, randomUUID(), 93000, 'bajo A', false)
  await run(fiesta)
  await run(wine)
  assert.ok(!(await run(harina)).huntEligible)
  const p = match.join({ id: user.id, name: 'Siete' })
  assert.ok(!match.privateState(p).huntEligible)
  match.publicCoins.mission(p, 120000, 'cordero')
  await match.publicCoins.flush()
  assert.ok(match.privateState(p).huntEligible && !p.huntUnlocked)
})

test('Doce puntas · solo se registra una entrega aunque lleguen dos cierres y se reenvíe el recibo', options, async t => {
  const { register, history, hunt, users } = await setup(t)
  const p = await register('Cazador')
  await users.updateOne({ _id: new ObjectId(p.id) }, { $set: completed })
  const tokens = [randomUUID(), randomUUID()]
  const results = await Promise.all(tokens.map(token => hunt(p.id, date, token, 340000)))
  assert.equal(results.filter(r => r.reward.error === 'completed').length, 1)
  const index = results.findIndex(r => r.reward.first)
  const first = results[index]
  assert.equal(first.reward.xp, 80)
  assert.equal(first.coins, 0)
  assert.deepEqual((await hunt(p.id, date, tokens[index], 340000)).reward, first.reward)
  const repeat = await hunt(p.id, date + 600000, randomUUID(), 300000)
  assert.equal(repeat.reward.error, 'completed')
  assert.equal(repeat.coins, 0)
  const { missions } = await history(p)
  assert.equal(missions.hunt.runs, 1)
  assert.equal(missions.hunt.best, 340000)
  assert.deepEqual(missions.hunt.recent, [{ at: date, elapsed: 340000, coins: 0, xp: 80 }])
  assert.equal((await users.findOne({ _id: new ObjectId(p.id) })).xp, 80)
})

test('Doce puntas · se mantienen las partidas antiguas sin admitir otra entrega', options, async t => {
  const { register, history, hunt, users } = await setup(t)
  const p = await register('Veterana')
  const recent = [{ at: date + 600000, elapsed: 300000, coins: 0, xp: 0 }, { at: date, elapsed: 340000, coins: 0, xp: 80 }]
  const previous = { runs: 2, best: 300000, bestAt: date + 600000 }
  const receipts = recent.map(({ at, ...reward }) => ({ token: randomUUID(), at, reward })).reverse()
  await users.updateOne({ _id: new ObjectId(p.id) }, { $set: { 'missions.hunt': { ...previous, receipts } } })
  assert.equal((await hunt(p.id, date + 1200000, randomUUID(), 290000)).reward.error, 'completed')
  assert.deepEqual((await history(p)).missions.hunt, { ...previous, recent })
})

test('A la espera · exige las dos lecciones anteriores, sin nivel mínimo y con un único recibo', options, async t => {
  const { register, history, db, users, ambush, poaching } = await setup(t)
  const p = await register('Torreta')
  const query = { _id: new ObjectId(p.id) }
  const auth = await setupAuth(express(), db)
  const login = () => auth.identify({ headers: { cookie: p.cookie } }, { forMatch: true })
  const panel = setupPanelStats(db)
  const stats = async () => (await panel.detail(p.id)).missions.public.ambush
  for (const kind of ['hunt', 'poaching']) {
    await users.updateOne(query, { $set: { missions: { [kind]: { runs: 1 } }, coins: 25 } })
    assert.equal((await ambush(p.id, date, randomUUID(), 120000)).reward.error, 'locked')
    assert.equal((await stats()).eligible, false)
    assert.equal((await login()).ambushUnlocked, false)
    assert.ok(!(await history(p)).missions.ambush)
  }
  // Basta con las dos licencias antiguas, aun sin nivel ni mesa de trabajo.
  await users.updateOne(query, { $set: { 'missions.hunt.runs': 1 } })
  assert.equal((await stats()).eligible, true)
  assert.equal((await login()).level, 1)
  const tokens = [randomUUID(), randomUUID()]
  const results = await Promise.all(tokens.map(token => ambush(p.id, date, token, 235000)))
  const first = results.findIndex(r => r.reward.first)
  assert.notEqual(first, -1)
  assert.equal(results[1 - first].reward.error, 'completed')
  assert.equal(results[first].reward.xp, 80)
  assert.equal(results[first].coins, 25)
  assert.deepEqual((await ambush(p.id, date + 1, tokens[first], 235000)).reward, results[first].reward)
  assert.equal((await ambush(p.id, date + 600000, randomUUID(), 123000)).reward.error, 'completed')
  const expected = { runs: 1, best: 235000, bestAt: date, recent: [
    { at: date, elapsed: 235000, coins: 0, xp: 80 }
  ] }
  assert.deepEqual((await history(p)).missions.ambush, expected)
  const report = await panel.detail(p.id)
  assert.deepEqual(report.missions.public.ambush, { ...expected, eligible: false })
  assert.equal(report.missions.solo.ambush, undefined)
  assert.equal(report.player.modes.public.missions, 3)
  assert.equal((await login()).ambushUnlocked, true)
  assert.equal((await poaching(p.id, date + 900000, randomUUID(), 200000)).reward.error, 'completed')
  assert.deepEqual((await history(p)).missions.ambush, expected)
  const saved = await users.findOne(query)
  assert.equal(saved.xp, 80)
  assert.equal(saved.coins, 25)
})

test('A la espera · el límite de experiencia no impide aprender la receta', options, async t => {
  const { register, ambush, users, db } = await setup(t)
  const p = await register('Carrasca')
  const query = { _id: new ObjectId(p.id) }
  await users.updateOne(query, { $set: { 'missions.hunt.runs': 1, 'missions.poaching.runs': 1, xp: MAX_XP - 3 } })
  const { reward } = await ambush(p.id, date, randomUUID(), 159000)
  assert.equal(reward.xp, 3)
  assert.equal((await users.findOne(query)).xp, MAX_XP)
  const auth = await setupAuth(express(), db)
  assert.ok((await auth.identify({ headers: { cookie: p.cookie } }, { forMatch: true })).ambushUnlocked)
})

test('Ni un tiro más · exige Doce puntas, se guarda una sola vez y conserva el permiso', options, async t => {
  const { register, history, db, users, match, poaching } = await setup(t)
  const p = await register('Mirador')
  const query = { _id: new ObjectId(p.id) }
  const auth = await setupAuth(express(), db)
  const login = () => auth.identify({ headers: { cookie: p.cookie } }, { forMatch: true })
  await users.updateOne(query, { $set: { ...completed, coins: 25 } })
  assert.equal((await poaching(p.id, date, randomUUID(), 120000)).reward.error, 'locked')
  assert.ok(!(await history(p)).missions.poaching)
  // Las licencias antiguas también sirven aunque quede otro encargo pendiente.
  await users.updateOne(query, { $set: { 'missions.hunt.runs': 1, 'missions.harina.runs': 0 } })
  const player = match.join(await login())
  assert.ok(player.huntUnlocked && !player.huntEligible && !match.privateState(player).poachingUnlocked)
  const tokens = [randomUUID(), randomUUID()]
  const attempts = await Promise.all(tokens.map(token => poaching(p.id, date, token, 260000)))
  const index = attempts.findIndex(r => r.reward.first)
  assert.notEqual(index, -1)
  const first = attempts[index], token = tokens[index]
  assert.equal(attempts[1 - index].reward.error, 'completed')
  assert.equal(first.reward.xp, 80)
  assert.equal(first.coins, 25)
  assert.deepEqual((await poaching(p.id, date + 1, token, 260000)).reward, first.reward)
  const repeat = await poaching(p.id, date + 600000, randomUUID(), 245000)
  assert.equal(repeat.reward.error, 'completed')
  assert.equal(repeat.coins, 25)
  match.disconnect(player)
  assert.ok(match.privateState(match.join(await login())).poachingUnlocked)
  assert.deepEqual((await history(p)).missions.poaching, {
    runs: 1, best: 260000, bestAt: date, recent: [
      { at: date, elapsed: 260000, coins: 0, xp: 80 }
    ]
  })
  const { missions } = await setupPanelStats(db).detail(p.id)
  assert.equal(missions.public.poaching.eligible, false)
  assert.equal(missions.public.ambush.eligible, true)
  await users.updateOne(query, { $set: { 'missions.poaching.runs': 3 } })
  assert.equal((await poaching(p.id, date + 700000, randomUUID(), 223000)).reward.error, 'completed')
  assert.equal((await history(p)).missions.poaching.runs, 3)
})

test('Povedilla · 20 monedas por entrega, XP inicial y récord sin duplicar recibos', options, async t => {
  const { register, history, harina } = await setup(t)
  const p = await register('Povedilla')
  const token = randomUUID()
  const first = await harina(p.id, date, token, 340000)
  await harina(p.id, date, token, 340000)
  const repeat = await harina(p.id, date + 600000, randomUUID(), 300000)
  assert.equal(first.reward.xp, 80)
  assert.equal(first.coins, 20)
  assert.equal(repeat.reward.xp, 0)
  assert.equal(repeat.coins, 40)
  const { missions } = await history(p)
  assert.equal(missions.harina.runs, 2)
  assert.equal(missions.harina.best, 300000)
  assert.equal(missions.harina.recent.length, 2)
})

test('Feria · un cobro por recibo, saldo suficiente y premio de experiencia solo en la primera vuelta', options, async t => {
  const { register, history, users, fiesta, fine } = await setup(t)
  const p = await register('Feria')
  await users.updateOne({ _id: new ObjectId(p.id) }, { $set: { coins: 15 } })
  const token = randomUUID()
  const receipts = await Promise.all([fine(p.id, date, token), fine(p.id, date, token)])
  assert.ok(receipts.every(r => r.reward.paid && r.coins === 5))
  assert.equal((await fine(p.id, date, randomUUID())).reward.error, 'funds')
  const reward = randomUUID()
  const first = await fiesta(p.id, date + 1000, reward, 340000)
  await fiesta(p.id, date + 1000, reward, 340000)
  const repeat = await fiesta(p.id, date + 2000, randomUUID(), 300000)
  assert.equal(first.reward.xp, 80)
  assert.equal(repeat.reward.xp, 0)
  assert.equal(repeat.coins, 45)
  const { missions } = await history(p)
  assert.equal(missions.fiesta.runs, 2)
  assert.equal(missions.fiesta.best, 300000)
  assert.equal(missions.fiesta.recent.length, 2)
})

test('El historial de misiones solo muestra las propias, sin claves ni recibos', options, async t => {
  const { register, history, mowing } = await setup(t)
  const [a, b] = await Promise.all(['Alba', 'Pedro'].map(register))
  await history(null)
  const empty = { missions: { mowing: { runs: 0, best: null, bestAt: null, recent: [] } } }
  assert.deepEqual(await history(a), empty)
  const token = randomUUID()
  await mowing(a.id, date, token, 340000)
  await mowing(a.id, date, token, 340000)
  await mowing(a.id, date + 600000, randomUUID(), 271500)
  assert.deepEqual(await history(b, '?userId=' + a.id), empty)
  assert.deepEqual(await history(a, '?userId=' + b.id), { missions: { mowing: {
    runs: 2, best: 271500, bestAt: date + 600000, recent: [
      { at: date + 600000, elapsed: 271500, coins: 6, xp: 0 },
      { at: date, elapsed: 340000, coins: 6, xp: 80 }
    ]
  } } })
})

test('El forraje paga una vez por recibo, 80 XP en la primera y conserva su propio récord y fechas', options, async t => {
  const { register, history, users, mowing, forage } = await setup(t)
  const a = await register('Cuadras')
  const _id = ObjectId.createFromHexString(a.id)
  const before = await users.findOne({ _id })
  const token = randomUUID()
  const paid = await Promise.all([
    forage(a.id, date, token, 180000),
    forage(a.id, date, token, 180000),
    mowing(a.id, date, randomUUID(), 120000)
  ])
  assert.deepEqual(paid.map(p => p.amount).sort((a, b) => a - b), [0, 6, 10])
  const again = await forage(a.id, date + 600000, randomUUID(), 150000)
  assert.equal(again.amount, 10)
  const after = await users.findOne({ _id })
  assert.equal(after.coins, (before.coins ?? 0) + 26)
  assert.equal(after.xp, (before.xp ?? 0) + 160)
  const { missions } = await history(a)
  assert.equal(missions.mowing.runs, 1)
  assert.deepEqual(missions.forage, {
    runs: 2, best: 150000, bestAt: date + 600000, recent: [
      { at: date + 600000, elapsed: 150000, coins: 10, xp: 0 },
      { at: date, elapsed: 180000, coins: 10, xp: 80 }
    ]
  })
})

test('La ficha distingue el piso rechazado del reservado y oculta los recibos de la cuenta', options, async t => {
  const { register, users, history, housing } = await setup(t)
  const [a, b] = await Promise.all(['Porton', 'Vecino'].map(register))
  const _id = ObjectId.createFromHexString(a.id)
  await users.updateOne({ _id }, { $set: { coins: 125 } })
  await housing(a.id, date, randomUUID(), 93000, 'bajo A', false)
  await housing(a.id, date + 120000, randomUUID(), 74000, 'tercero B', true)
  const { missions } = await history(a)
  assert.deepEqual(missions.housing, {
    runs: 2, best: 74000, bestAt: date + 120000, recent: [
      { at: date + 120000, elapsed: 74000, coins: -100, xp: 0, flat: 'tercero B', paid: true },
      { at: date, elapsed: 93000, coins: 0, xp: 80, flat: 'bajo A', paid: false }
    ]
  })
  assert.equal((await history(b, '?userId=' + a.id)).missions.housing, undefined)
})

test('Al recortar las 32 últimas misiones conserva la fecha del récord antiguo y los totales', options, async t => {
  const { register, history, users, mowing } = await setup(t)
  const a = await register('Huertas')
  const _id = ObjectId.createFromHexString(a.id)
  const run = (i, elapsed) => mowing(a.id, date + i * 600000, randomUUID(), elapsed)
  await run(0, 250000)
  for (let i = 1; i < 32; i++) await run(i, 300000 + i)
  // Simula una cuenta anterior justo antes de perder el recibo del récord.
  await users.updateOne({ _id }, { $unset: { 'missions.mowing.bestAt': '' } })
  assert.equal((await history(a)).missions.mowing.bestAt, date)
  await run(32, 300032)
  const { missions: { mowing: rows } } = await history(a)
  assert.equal(rows.runs, 33)
  assert.equal(rows.best, 250000)
  assert.equal(rows.bestAt, date)
  assert.deepEqual(rows.recent, Array.from({ length: 32 }, (_, i) => ({
    at: date + (32 - i) * 600000, elapsed: 300032 - i, coins: 6, xp: 0
  })))
  await run(33, 250000)
  assert.equal((await history(a)).missions.mowing.bestAt, date)
  await run(34, 240000)
  assert.equal((await history(a)).missions.mowing.bestAt, date + 34 * 600000)
})

test('La fecha de un récord antiguo sin recibo es desconocida, incluso si luego se iguala', () => {
  const receipt = elapsed => ({ at: date, reward: { elapsed } })
  assert.equal(mowingBestAt({ best: 100000, receipts: [receipt(200000)] }), null)
  assert.equal(mowingBestAt({ best: 100000, bestAt: null, receipts: [receipt(100000)] }), null)
})
