import express from 'express'
import { setTimeout as sleep } from 'node:timers/promises'
import { ObjectId } from 'mongodb'
import { missionBestAt } from './publicRewards.js'
import { publicMissions, wineProgress, corderoEligible } from './wineProgress.js'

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
  await Promise.all([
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
            await history.replaceOne({ id, userId: row.userId }, row, { upsert: true })
            break
          } catch (error) {
            if (job.next) break
            if (attempt === 2) {
              // An active player gets a new checkpoint. A final result has
              // no later write, so give it one more chance after an outage.
              if (!closing && job.canDefer && row.status !== 'active') {
                const timer = setTimeout(() => save(row, false), 15000)
                deferred.set(id, { row, timer: timer.unref() })
                break
              }
              console.error('No se pudo guardar la partida', id, error.name)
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
  function save(row, canDefer = true) {
    const retry = deferred.get(row.id)
    if (retry) {
      clearTimeout(retry.timer)
      deferred.delete(row.id)
    }
    const queued = pending.get(row.id)
    if (queued) {
      queued.next = row
      queued.canDefer = canDefer
      return
    }
    const job = { userId: row.userId, next: row, canDefer }
    pending.set(row.id, job)
    job.done = write(row.id, job)
  }
  function flush(userId) {
    if (userId === undefined) closing = true
    for (const { row } of deferred.values()) {
      if (closing || row.userId === userId) save(row, false)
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
    'missions.cordero.receipts.reward.fined': 1
  }
  for (const kind of publicMissions) {
    for (const field of ['runs', 'best', 'bestAt', 'receipts.at', 'receipts.reward.elapsed', 'receipts.reward.coins', 'receipts.reward.xp']) {
      missionProjection['missions.' + kind + '.' + field] = 1
    }
  }
  router.get('/missions', async (req, res) => {
    const _id = ObjectId.createFromHexString(res.locals.userId)
    const user = await db.collection('users').findOne({ _id }, { projection: missionProjection })
    const missions = {}
    const { wineEligible, wineDone, barAccess } = wineProgress(user ?? {})
    for (const kind of publicMissions) {
      const mission = user?.missions?.[kind]
      if (kind === 'cordero' ? !corderoEligible(user ?? {}) :
          kind === 'wine' ? !wineEligible && !wineDone : !mission && kind !== 'mowing') continue
      const recent = (mission?.receipts ?? []).slice(-32)
        .map(({ at, reward: { elapsed, coins, xp, flat, paid, fined } }) => ({
          at, elapsed, coins, xp, ...(kind === 'housing' && { flat, paid }),
          ...(kind === 'cordero' && { fined })
        }))
        .sort((a, b) => b.at - a.at)
      missions[kind] = {
        runs: mission?.runs ?? 0, best: mission?.best ?? null, bestAt: missionBestAt(mission), recent,
        ...(kind === 'wine' && { barAccess })
      }
    }
    res.json({ missions })
  })
  router.get('/:id', async (req, res) => {
    const row = await history.findOne({ id: req.params.id, userId: res.locals.userId }, {
      projection: { _id: 0, userId: 0 }
    })
    if (!row) return res.status(404).json({ error: 'Partida no encontrada.' })
    res.json({ match: currentStatus(row) })
  })
  app.use('/api/history', router)
  return { save, flush }
}
