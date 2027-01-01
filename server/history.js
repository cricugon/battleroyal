import express from 'express'
import { setTimeout as sleep } from 'node:timers/promises'
import { ObjectId } from 'mongodb'
import { PAGE_SIZE as capturePageSize, emptySummary } from '../shared/captures.js'
import { missionBestAt } from './publicRewards.js'
import { publicMissions, wineProgress, corderoEligible, knowsVega } from './wineProgress.js'
import { available as sphinxAvailable, WAIT } from '../shared/sphinx.js'

const pageSize = 10
const newest = { startedAt: -1, id: -1 }
const listFields = {
  _id: 0, id: 1, mode: 1, startedAt: 1, endedAt: 1, durationMs: 1, status: 1,
  kills: 1, deaths: 1, bestStreak: 1, team: 1, blue: 1, red: 1, winner: 1,
  rank: 1, playerCount: 1, outcome: 1
}
const countOutcome = value => ({ $sum: { $cond: [{ $eq: ['$outcome', value] }, 1, 0] } })
const totals = {
  _id: null, total: { $sum: 1 }, kills: { $sum: '$kills' }, deaths: { $sum: '$deaths' },
  durationMs: { $sum: '$durationMs' }, bestKills: { $max: '$kills' }, bestStreak: { $max: '$bestStreak' },
  wins: countOutcome('win'), losses: countOutcome('loss'), draws: countOutcome('draw')
}
const empty = { total: 0, kills: 0, deaths: 0, durationMs: 0, bestKills: 0, bestStreak: 0, wins: 0, losses: 0, draws: 0 }

// A terminated process cannot send a final snapshot. Treat four missed
// checkpoints as an interruption without modifying another server's rows.
function currentStatus(row) {
  const last = row.startedAt + row.durationMs
  if (row.status === 'active' && Date.now() - last > 120000) {
    return { ...row, status: 'interrupted', endedAt: last }
  }
  return row
}

export async function setupHistory(app, db, auth) {
  const history = db.collection('matchHistory')
  const captures = db.collection('captures')
  const latest = { at: -1, _id: -1 }
  await Promise.all([
    captures.createIndex({ userId: 1, ...latest }),
    history.createIndex({ id: 1 }, { unique: true }),
    history.createIndex({ userId: 1, ...newest }),
    history.createIndex({ userId: 1, mode: 1, ...newest })
  ])

  // Snapshots are cumulative. While Mongo is writing one, we only need the
  // most recent replacement. Never let a slow checkpoint overwrite a result.
  const pending = new Map()
  const deferred = new Map()
  let closing = false
  async function write(id, job) {
    try {
      while (job.next) {
        const row = job.next
        job.next = null
        for (let attempt = 0; ; attempt++) {
          try {
            await job.collection.replaceOne(job.filter, row, { upsert: true })
            break
          } catch (error) {
            if (job.next) break
            if (attempt === 2) {
              // An active player gets a new checkpoint. A final result has
              // no later write, so give it one more chance after an outage.
              if (!closing && job.canDefer && row.status !== 'active') {
                const timer = setTimeout(() => save(row, false, job.collection), 15000)
                deferred.set(id, { row, collection: job.collection, timer: timer.unref() })
                break
              }
              console.error('No se pudo guardar el historial', id, error.name)
              break
            }
            await sleep(100 * (attempt + 1))
          }
        }
      }
    } finally {
      pending.delete(id)
    }
  }
  function save(row, canDefer = true, collection = history) {
    // Los puntos de control comparten id. Cada captura conserva su propio
    // ObjectId incluso si se pierde la respuesta de Mongo y hay que repetir.
    const id = collection === captures ? row._id : row.id
    const retry = deferred.get(id)
    if (retry) {
      clearTimeout(retry.timer)
      deferred.delete(id)
    }
    const queued = pending.get(id)
    if (queued) {
      queued.next = row
      queued.canDefer = canDefer
      return
    }
    const filter = collection === captures ? { _id: id } : { id, userId: row.userId }
    const job = { userId: row.userId, next: row, canDefer, collection, filter }
    pending.set(id, job)
    job.done = write(id, job)
  }
  function capture(player, row) {
    if (player.bot || player.team) return
    save({ ...row, _id: new ObjectId(), userId: player.id }, true, captures)
  }
  function flush(userId) {
    if (userId === undefined) closing = true
    for (const { row, collection } of deferred.values()) {
      if (closing || row.userId === userId) save(row, false, collection)
    }
    const tasks = []
    for (const job of pending.values()) {
      if (userId === undefined || job.userId === userId) tasks.push(job.done)
    }
    return Promise.all(tasks)
  }

  const router = express.Router()
  router.use(async (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const user = await auth.identify(req)
    if (!user) return res.status(401).json({ error: 'Inicia sesión para ver tu historial.' })
    res.locals.userId = user.id
    await flush(user.id)
    next()
  })
  router.get('/', async (req, res) => {
    const { mode = 'all', page: raw = '1' } = req.query
    if (!['all', 'public', 'duel'].includes(mode) || typeof raw !== 'string' || !/^[1-9]\d{0,14}$/.test(raw)) {
      return res.status(400).json({ error: 'Modo o página de historial no válidos.' })
    }
    const page = Number(raw)
    const filter = { userId: res.locals.userId }
    if (mode !== 'all') filter.mode = mode
    // Both branches see the same records, even if a game ends during this read.
    const { matches, stats } = await history.aggregate([
      { $match: filter },
      { $sort: newest },
      { $project: listFields },
      { $facet: {
        matches: [{ $skip: (page - 1) * pageSize }, { $limit: pageSize }],
        stats: [{ $group: totals }]
      } }
    ]).next()
    const { _id, total, ...summary } = stats[0] || empty
    res.json({ matches: matches.map(currentStatus), page, pageSize, total, summary })
  })
  const missionProjection = {
    _id: 0, 'missions.housing.receipts.reward.flat': 1, 'missions.housing.receipts.reward.paid': 1,
    'missions.sphinx.receipts.reward.flat': 1, 'missions.sphinx.receipts.reward.paid': 1,
    'missions.cordero.receipts.reward.fined': 1, 'missions.pigs.receipts.reward.pen': 1
  }
  for (const kind of publicMissions) {
    for (const field of ['runs', 'best', 'bestAt', 'receipts.at', 'receipts.reward.elapsed', 'receipts.reward.coins', 'receipts.reward.xp']) {
      missionProjection['missions.' + kind + '.' + field] = 1
    }
  }
  router.get('/missions', async (req, res) => {
    const _id = ObjectId.createFromHexString(res.locals.userId)
    const guide = req.query.guide === '1'
    const projection = guide ? {
      ...missionProjection, vegaVisited: 1, vegaPlots: 1, navaOwned: 1, 'boleaLots.plot': 1,
      'housingReservation.at': 1, 'housingReservation.mode': 1, 'housingReservation.flat': 1, sphinxPaid: 1
    } : missionProjection
    const user = await db.collection('users').findOne({ _id }, { projection })
    const missions = {}
    const { wineEligible, wineDone, barAccess } = wineProgress(user ?? {})
    for (const kind of publicMissions) {
      const mission = user?.missions?.[kind]
      if (!guide && (kind === 'cordero' ? !corderoEligible(user ?? {}) :
          kind === 'wine' ? !wineEligible && !wineDone : !mission && kind !== 'mowing')) continue
      const recent = (mission?.receipts ?? []).slice(-32)
        .map(({ at, reward: { elapsed, coins, xp, flat, paid, fined, pen } }) => ({
          at, elapsed, coins, xp, ...((kind === 'housing' || kind === 'sphinx') && { flat, paid }),
          ...(kind === 'cordero' && { fined }), ...(kind === 'pigs' && { pen })
        }))
        .sort((a, b) => b.at - a.at)
      missions[kind] = {
        runs: mission?.runs ?? 0, best: mission?.best ?? null, bestAt: missionBestAt(mission), recent,
        ...(kind === 'wine' && { barAccess })
      }
    }
    if (!guide) return res.json({ missions })
    // La guía solo necesita saber si se cumple cada requisito. El identificador de
    // la reserva y las parcelas concretas siguen siendo privados.
    const reservation = user?.housingReservation
    const opens = reservation?.at + WAIT
    const sphinxAt = Number.isSafeInteger(opens) && sphinxAvailable(reservation, false, opens) ? opens : null
    res.json({ missions, access: {
      knowsVega: knowsVega(user ?? {}), garden: !!user?.vegaPlots?.length, field: !!user?.navaOwned?.length,
      plot: !!user?.boleaLots?.length,
      reserved: !!reservation, sphinxAt, sphinxReady: sphinxAvailable(reservation, user?.sphinxPaid, Date.now()),
      sphinxPaid: !!user?.sphinxPaid
    } })
  })
  router.get('/captures', async (req, res) => {
    const { kind = 'all', page: raw = '1' } = req.query
    if (!['all', 'fish', 'hunt', 'crayfish', 'birds'].includes(kind) || typeof raw !== 'string' || !/^[1-9]\d{0,14}$/.test(raw)) {
      return res.status(400).json({ error: 'Tipo o página de capturas no válidos.' })
    }
    const page = Number(raw)
    // Los récords abarcan toda la cuenta aunque se filtre la lista.
    const result = await captures.aggregate([
      { $match: { userId: res.locals.userId } },
      { $sort: latest },
      { $facet: {
        rows: [
          ...(kind === 'all' ? [] : [{ $match: { kind } }]),
          { $skip: (page - 1) * capturePageSize }, { $limit: capturePageSize },
          { $project: { _id: 0, userId: 0 } }
        ],
        stats: [{ $group: {
          _id: '$kind', rows: { $sum: 1 }, quantity: { $sum: '$count' },
          weight: { $max: '$weight' }, size: { $max: '$size' }, batch: { $max: '$count' },
          rare: { $sum: { $cond: ['$rare', 1, 0] } }
        } }]
      } }
    ]).next()
    const summary = emptySummary()
    let total = 0
    for (const stat of result.stats) {
      if (kind === 'all' || stat._id === kind) total += stat.rows
      if (stat._id === 'fish') Object.assign(summary, { fish: stat.rows, bestFish: stat.weight })
      if (stat._id === 'hunt') Object.assign(summary, { hunt: stat.rows, bestHunt: stat.size })
      if (stat._id === 'crayfish') Object.assign(summary, { crayfish: stat.quantity, bestCrayfish: stat.batch })
      if (stat._id === 'birds') Object.assign(summary, { birds: stat.rows, rareBirds: stat.rare })
    }
    res.json({ captures: result.rows, page, pageSize: capturePageSize, total, summary })
  })
  router.get('/:id', async (req, res) => {
    const row = await history.findOne({ id: req.params.id, userId: res.locals.userId }, {
      projection: { _id: 0, userId: 0 }
    })
    if (!row) return res.status(404).json({ error: 'Partida no encontrada.' })
    res.json({ match: currentStatus(row) })
  })
  app.use('/api/history', router)
  return { save, capture, flush }
}
