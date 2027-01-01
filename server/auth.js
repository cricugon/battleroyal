import { knowsVega } from './wineProgress.js'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { promisify } from 'node:util'
import express from 'express'
import { ObjectId } from 'mongodb'
import { isAvatar } from '../shared/avatar.js'
import { avatarLevel, levelForXp, xpForLevel } from '../shared/levels.js'
import { validLoadout } from '../shared/skins.js'
import { OFFERS } from '../shared/store.js'
import { birdGear } from '../shared/tackle.js'
import { nextBirdSale } from '../shared/birdSales.js'
import { purchaseBox } from './rewards.js'
import { progressFields, wineProgress, corderoEligible, huntEligible, poachingDone } from './wineProgress.js'
import { pendingPlots } from './plotReturn.js'

const accessoryIds = new Set(OFFERS.filter(offer => offer.upgrade).map(offer => offer.id))
const derive = promisify(scrypt)
export const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
const placeholder = { salt: randomBytes(16).toString('hex'), key: randomBytes(32).toString('hex') }
const cookieName = 'robledo_sid'
const lifetime = 7 * 24 * 60 * 60 * 1000
const cookiePattern = /(?:^|;\s*)robledo_sid=([\w-]{43})(?:;|$)/
const digest = value => createHash('sha256').update(value).digest('hex')

function sessionKey(req) {
  const token = cookiePattern.exec(req.headers?.cookie || '')?.[1]
  return token ? digest(token) : null
}

function cookieOptions(req) {
  return {
    httpOnly: true, sameSite: 'lax', path: '/',
    secure: req.secure || /^(1|true)$/i.test(process.env.COOKIE_SECURE || '')
  }
}

const playerFields = { name: 1, kills: 1, deaths: 1, avatar: 1, equippedSkins: 1, xp: 1,
  storeUpgrades: 1, disabledUpgrades: 1, storeVersion: 1, bigBag: 1,
  'housingReservation.at': 1, 'housingReservation.flat': 1, 'housingReservation.mode': 1, sphinxPaid: 1 }
const profileFields = { ...playerFields, ownedSkins: 1, skinCounts: 1, coins: 1, shopVersion: 1, workFraction: 1,
  missionNoticeSeen: 1, missionGuideSeen: 1, updateNoticeSeen: 1, reportNoticeSeen: 1, rentNoticeSeen: 1, salesIntroSeen: 1 }
function profile(account) {
  if (!account) return null
  const { _id, name, kills, deaths, avatar, ownedSkins, equippedSkins, skinCounts, coins, shopVersion } = account
  const { storeUpgrades, disabledUpgrades, storeVersion } = account
  const xp = account.xp ?? 0
  const { flat, at, mode } = account.housingReservation ?? {}
  return { id: _id.toHexString(), name, kills, deaths, xp, level: levelForXp(xp), ...(isAvatar(avatar) && { avatar }),
    ...(account.workFraction && { workFraction: account.workFraction }),
    ...(account.missionNoticeSeen && { missionNoticeSeen: true }),
    ...(account.missionGuideSeen && { missionGuideSeen: true }),
    ...(account.updateNoticeSeen && { updateNoticeSeen: true }),
    ...(account.reportNoticeSeen && { reportNoticeSeen: true }),
    ...(account.rentNoticeSeen && { rentNoticeSeen: true }),
    ...(account.salesIntroSeen && { salesIntroSeen: true }),
    ...(flat && { housingReservation: { flat, at, mode } }),
    ...(account.sphinxPaid && { sphinxPaid: true }),
    ...(account.bigBag && { bigBag: true }),
    ...(storeUpgrades?.length && { storeUpgrades }), ...(disabledUpgrades?.length && { disabledUpgrades }),
    ...(storeVersion != null && { storeVersion }),
    ...(ownedSkins?.length && { ownedSkins }), ...(equippedSkins && { equippedSkins }),
    ...(skinCounts && { skinCounts }), ...(coins != null && { coins }), ...(shopVersion && { shopVersion }) }
}

// Bound both the memory used for rate limiting and outstanding scrypt jobs.
// The IP comes from Express, with the deployment's own trust proxy setting.
export function limiter() {
  const counters = new Map()
  return (key, limit, ms) => {
    const now = Date.now()
    let bucket = counters.get(key)
    if (!bucket || now >= bucket.until) bucket = { count: 0, until: now + ms }
    counters.delete(key)
    counters.set(key, bucket)
    if (counters.size > 4096) counters.delete(counters.keys().next().value)
    return ++bucket.count > limit ? Math.ceil((bucket.until - now) / 1000) : 0
  }
}

export async function setupAuth(app, db, playingSession = () => false, checkAccess = () => {}) {
  const users = db.collection('users')
  const sessions = db.collection('sessions')
  const events = new EventEmitter()
  const attempt = limiter()
  let pending = 0
  await Promise.all([
    users.createIndex({ normalized: 1 }, { unique: true }),
    sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  ])

  async function activeSession(req, switching = false) {
    const key = sessionKey(req)
    // The TTL monitor runs asynchronously. Expiry is enforced on every read.
    const session = key && await sessions.findOne({ _id: key, expiresAt: { $gt: new Date() } })
    await checkAccess(req, session?.userId.toHexString(), switching)
    return session
  }

  async function identify(req, { forMatch = false, collection = false, forEntry = false, forRoster = false } = {}) {
    const session = await activeSession(req)
    if (!session) return null
    // Entradas al menú o a la sala. Las verificaciones periódicas de la
    // sesión y las consultas de datos no cuentan como nuevas conexiones.
    const filter = { _id: session.userId }
    const projection = collection ? profileFields : { ...playerFields,
      ...((forEntry || forMatch) && { 'vegaReturn.pending': 1, 'vegaReturn.plots': 1, vegaPlots: 1, 'boleaLots.plot': 1 }),
      ...((forMatch || forRoster) && { createdAt: 1 }),
      ...(forMatch && { vegaVisited: 1, vespino: 1, navaOwned: 1, 'pigFarm.id': 1, carried: 1, wineResume: 1, fishingRod: 1, traps: 1, birdGear: 1, birdSales: 1, wood: 1,
        vegaRented: 1, navaRented: 1, vegaLeased: 1, navaLeased: 1,
        henStock: 1, woodTool: 1, stone: 1, pickaxe: 1, lynxBaitMadeAt: 1, taxidermySeen: 1, marketSeen: 1, 'farmStock.tools.axe': 1, 'farmStock.tools.chainsaw': 1,
        'kart.equipped': 1, ...progressFields }) }
    const account = forMatch || collection
      ? await users.findOneAndUpdate(filter, { $max: { lastSeenAt: Date.now() } }, { projection })
      : await users.findOne(filter, { projection })
    const user = profile(account)
    if (user && (forEntry || forMatch) && pendingPlots(account)) user.plotReturnPending = true
    if (user && (forMatch || forRoster)) {
      user.memberSince = account.createdAt instanceof Date ? account.createdAt.toISOString().slice(0, 7) : null
    }
    if (user && forMatch) {
      user.carried = account.carried
      user.vegaOwned = account.vegaPlots ?? []
      user.homePlots = (account.boleaLots??[]).map(lot=>lot.plot)
      user.homePlot = user.homePlots[0]??null
      for (const key of ['vegaRented','navaRented','vegaLeased','navaLeased']) user[key] = account[key] ?? []
      user.hasVespino = !!account.vespino
      user.vegaVisited = knowsVega(account)
      user.navaUnlocked = account.missions?.nava?.runs > 0
      user.navaOwned = account.navaOwned ?? []
      user.pigPen = account.pigFarm?.id ?? 0
      user.wood = account.wood
      user.stone = account.stone ?? 0
      user.pickaxe = account.pickaxe === true
      if (account.marketSeen) user.marketSeen = true
      if (account.lynxBaitMadeAt) user.lynxBaitMadeAt = account.lynxBaitMadeAt
      user.woodDone = account.missions?.wood?.runs > 0
      user.hensDone = account.missions?.hens?.runs > 0
      user.builderDone = account.missions?.builder?.runs > 0
      user.henStock = account.henStock
      if (user.woodDone) {
        if (account.farmStock?.tools?.axe === true) user.axe = true
        if (account.farmStock?.tools?.chainsaw === true) user.chainsaw = true
        if (account.woodTool === 'axe' || account.woodTool === 'chainsaw') user.woodTool = account.woodTool
      }
      Object.assign(user, wineProgress(account))
      if (user.wineEligible && account.wineResume) user.wineResume = account.wineResume
      user.corderoEligible = corderoEligible(account)
      user.huntEligible = huntEligible(account)
      user.huntUnlocked = account.missions?.hunt?.runs > 0
      user.poachingUnlocked = poachingDone(account)
      user.ambushUnlocked = user.poachingUnlocked && account.missions?.ambush?.runs > 0
      user.taxidermySeen = user.ambushUnlocked && account.taxidermySeen === true
      user.kartDone = account.missions?.kart?.runs > 0
      if (user.kartDone) user.kartParts = account.kart?.equipped ?? {}
      user.fishingDone = account.missions?.fishing?.runs > 0
      if (user.fishingDone && account.missions?.crayfish?.runs > 0) {
        user.crayfishDone = true
        user.traps = account.traps ?? 0
        if (account.missions?.birds?.runs > 0) {
          user.birdsDone = true
          user.birdGear = birdGear(account.birdGear)
          user.birdSellAt = nextBirdSale(account.birdSales)
        }
      }
      if (user.fishingDone && account.fishingRod) user.fishingRod = true
    }
    return user
  }

  async function record(id, deltaKills = 0, deltaDeaths = 0) {
    if (!ObjectId.isValid(id) || ![deltaKills, deltaDeaths].every(n => Number.isSafeInteger(n) && n >= 0)) {
      throw new TypeError('Estadísticas de partida inválidas.')
    }
    if (deltaKills || deltaDeaths) {
      await users.updateOne({ _id: new ObjectId(id) }, {
        $inc: { kills: deltaKills, deaths: deltaDeaths }
      })
    }
  }

  async function revoke(req) {
    const key = sessionKey(req)
    if (!key) return
    await sessions.deleteOne({ _id: key })
    events.emit('revoke', key)
  }

  async function signIn(req, res, register) {
    const fail = (status, error) => res.status(status).json({ error })
    const slow = seconds => {
      res.set('Retry-After', String(seconds))
      return fail(429, 'Demasiados intentos. Espera ' + seconds + ' segundos.')
    }
    const wait = attempt('ip:' + req.ip, 45, 60000)
    if (wait) return slow(wait)
    // Comprobar la conexión antes de crear cuentas. Un nombre escrito en
    // el formulario nunca basta para asociar la IP a una suspensión.
    await activeSession(req, true)
    const { name: raw, password, avatar } = req.body ?? {}
    if (register && avatar !== undefined && !isAvatar(avatar)) return fail(400, 'Avatar inválido.')
    if (register && avatar && avatarLevel(avatar) > 1) return fail(403, 'Este aspecto requiere subir de nivel.')
    const name = typeof raw === 'string' ? raw.trim().normalize('NFKC') : ''
    if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(name)) {
      return fail(400, 'Usa de 3 a 20 letras, números, guiones o guiones bajos.')
    }
    if (typeof password !== 'string' || password.length > 256 || !password.trim() ||
        [...password].length < 8 || [...password].length > 128) {
      return fail(400, 'La contraseña debe tener entre 8 y 128 caracteres.')
    }
    const normalized = name.toLowerCase()
    const retry = register
      ? attempt('register:' + req.ip, 18, 60000)
      : attempt('login:' + normalized, 10, 60000)
    if (retry) return slow(retry)
    if (pending >= 8) return fail(503, 'El servidor está ocupado. Vuelve a intentarlo en unos segundos.')

    let account
    pending++
    try {
      if (register) {
        const salt = randomBytes(16).toString('hex')
        const key = (await derive(password, salt, 32, scryptOptions)).toString('hex')
        account = { _id: new ObjectId(), name, normalized, salt, key, kills: 0, deaths: 0, xp: 0, createdAt: new Date(), lastSeenAt: Date.now() }
        if (avatar !== undefined) account.avatar = avatar
        try {
          await users.insertOne(account)
        } catch (error) {
          if (error.code === 11000) return fail(409, 'Ese nombre ya está en uso.')
          throw error
        }
      } else {
        account = await users.findOne({ normalized })
        const { salt, key } = account || placeholder
        const candidate = await derive(password, salt, 32, scryptOptions)
        if (!timingSafeEqual(candidate, Buffer.from(key, 'hex')) || !account) {
          return fail(401, 'Nombre o contraseña incorrectos.')
        }
        await checkAccess(req, account._id.toHexString())
        await users.updateOne({ _id: account._id }, { $max: { lastSeenAt: Date.now() } })
      }
    } finally {
      pending--
    }

    // Dos pestañas pueden haber abierto el formulario antes del primer
    // acceso. Tras validar la contraseña, conservar la cookie compartida
    // si ya controla una partida de esa cuenta hasta que se confirme el cambio.
    const key = sessionKey(req)
    if (!register && key && playingSession(account._id.toHexString(), key)) {
      const session = await activeSession(req)
      if (session?.userId.equals(account._id)) return res.json({ user: profile(account) })
    }
    await revoke(req)
    const token = randomBytes(32).toString('base64url')
    await sessions.insertOne({
      _id: digest(token), userId: account._id, expiresAt: new Date(Date.now() + lifetime)
    })
    res.cookie(cookieName, token, { ...cookieOptions(req), maxAge: lifetime })
    res.status(register ? 201 : 200).json({ user: profile(account) })
  }

  const router = express.Router()
  const json = express.json({ limit: '4kb' })
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  router.post('/register', json, (req, res) => signIn(req, res, true))
  router.post('/login', json, (req, res) => signIn(req, res, false))
  router.get('/me', async (req, res) => res.json({ user: await identify(req, { collection: true }) }))
  const acknowledge = field => async (req, res) => {
    const session = await activeSession(req)
    if (!session) return res.status(401).json({ error: 'Vuelve a iniciar sesión.' })
    // Otra pestaña puede haber cambiado la cuenta mientras se leía el aviso.
    if (req.body?.userId !== session.userId.toHexString()) return res.status(409).json({ error: 'La cuenta ha cambiado.' })
    const result = await users.updateOne({ _id: session.userId }, { $set: { [field]: true } })
    if (!result.matchedCount) return res.status(401).json({ error: 'Vuelve a iniciar sesión.' })
    res.json({ ok: true })
  }
  router.post('/mission-notice', json, acknowledge('missionNoticeSeen'))
  // Los clientes antiguos confirman el aviso de monedas por separado.
  router.post('/mission-guide-notice', json, acknowledge('missionGuideSeen'))
  router.post('/update-notice', json, acknowledge('updateNoticeSeen'))
  router.post('/report-notice', json, acknowledge('reportNoticeSeen'))
  router.post('/rent-notice', json, acknowledge('rentNoticeSeen'))
  router.post('/sales-intro', json, acknowledge('salesIntroSeen'))
  router.post('/shop', json, async (req, res) => {
    const session = await activeSession(req)
    if (!session) return res.status(401).json({ error: 'Inicia sesión para comprar cajas.' })
    const wait = attempt('shop:' + session.userId, 45, 60000)
    if (wait) {
      res.set('Retry-After', String(wait))
      return res.status(429).json({ error: 'Espera unos segundos antes de comprar otra caja.' })
    }
    const { account, reward, status, error } = await purchaseBox(users, session.userId, req.body, profileFields)
    if (error) return res.status(status).json({ error })
    res.json({ user: profile(account), reward })
  })
  router.post('/avatar', json, async (req, res) => {
    const session = await activeSession(req)
    if (!session) return res.status(401).json({ error: 'Inicia sesión para guardar tu avatar.' })
    // Older clients send the avatar alone. They must not reset a loadout.
    const combined = Object.hasOwn(req.body ?? {}, 'equippedSkins')
    const skinsOnly = combined && !Object.hasOwn(req.body, 'avatar')
    const changesUpgrades = combined && Object.hasOwn(req.body, 'disabledUpgrades')
    const avatar = combined ? req.body.avatar : req.body
    if (!skinsOnly && !isAvatar(avatar)) return res.status(400).json({ error: 'Avatar inválido.' })
    const expectedKeys = (skinsOnly ? 1 : 2) + Number(changesUpgrades)
    if (combined && (Object.keys(req.body).length !== expectedKeys || !validLoadout(req.body.equippedSkins))) {
      return res.status(400).json({ error: 'El acabado no corresponde al arma.' })
    }
    if (changesUpgrades) {
      const ids = req.body.disabledUpgrades
      if (!Array.isArray(ids) || ids.length > accessoryIds.size || ids.some(id => !accessoryIds.has(id)) || new Set(ids).size !== ids.length) {
        return res.status(400).json({ error: 'Selección de accesorios no válida.' })
      }
    }
    const wait = attempt('avatar:' + session.userId, 30, 60000)
    if (wait) {
      res.set('Retry-After', String(wait))
      return res.status(429).json({ error: 'Espera unos segundos antes de volver a guardar tu avatar.' })
    }
    // Only the authenticated account's loadout changes, even when another
    // session is playing and match statistics are being updated concurrently.
    const fields = skinsOnly ? {} : { avatar }, filter = { _id: session.userId }
    const required = skinsOnly ? 1 : avatarLevel(avatar)
    if (required > 1) filter.xp = { $gte: xpForLevel(required) }
    if (combined) {
      fields.equippedSkins = req.body.equippedSkins
      const selected = Object.values(fields.equippedSkins)
      if (selected.length) filter.ownedSkins = { $all: selected }
    }
    if (changesUpgrades) {
      fields.disabledUpgrades = req.body.disabledUpgrades
      if (fields.disabledUpgrades.length) filter.storeUpgrades = { $all: fields.disabledUpgrades }
    }
    const account = await users.findOneAndUpdate(filter, {
      $set: fields
    }, { projection: profileFields, returnDocument: 'after' })
    if (!account && filter.storeUpgrades) return res.status(403).json({ error: 'Comprueba tu nivel, tus skins y los accesorios comprados.' })
    if (!account && filter.xp) {
      const skins = filter.ownedSkins ? ' y tener las skins elegidas en tu colección' : ''
      return res.status(403).json({ error: 'Necesitas alcanzar el nivel ' + required + skins + '.' })
    }
    if (!account && filter.ownedSkins) return res.status(403).json({ error: 'Solo puedes equipar skins de tu colección.' })
    if (!account) return res.status(401).json({ error: 'Vuelve a iniciar sesión.' })
    const user = profile(account)
    events.emit('avatar', user.id, user.avatar, user.equippedSkins, fields.disabledUpgrades)
    res.json({ user })
  })
  router.post('/logout', async (req, res) => {
    await revoke(req)
    res.clearCookie(cookieName, cookieOptions(req))
    res.json({ user: null })
  })
  router.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' })
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Solicitud demasiado grande.' })
    next(err)
  })
  app.use('/api', router)
  return { identify, record, sessionKey, revoke, events }
}
