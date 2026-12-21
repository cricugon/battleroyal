import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { promisify } from 'node:util'
import express from 'express'
import { ObjectId } from 'mongodb'

const derive = promisify(scrypt)
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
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

function profile(account) {
  if (!account) return null
  const { _id, name, kills, deaths } = account
  return { id: _id.toHexString(), name, kills, deaths }
}

// Bound both the memory used for rate limiting and outstanding scrypt jobs.
// The IP comes from Express, with the deployment's own trust proxy setting.
function limiter() {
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

export async function setupAuth(app, db) {
  const users = db.collection('users')
  const sessions = db.collection('sessions')
  const events = new EventEmitter()
  const attempt = limiter()
  let pending = 0
  await Promise.all([
    users.createIndex({ normalized: 1 }, { unique: true }),
    sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  ])

  async function identify(req, { forMatch = false } = {}) {
    const key = sessionKey(req)
    if (!key) return null
    // The TTL monitor runs asynchronously. Expiry is enforced on every read.
    const session = await sessions.findOne({ _id: key, expiresAt: { $gt: new Date() } })
    if (!session) return null
    const account = await users.findOne({ _id: session.userId }, {
      projection: { name: 1, kills: 1, deaths: 1, ...(forMatch && { createdAt: 1 }) }
    })
    const user = profile(account)
    if (user && forMatch) {
      user.memberSince = account.createdAt instanceof Date ? account.createdAt.toISOString().slice(0, 7) : null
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
    const { name: raw, password } = req.body ?? {}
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
        account = { _id: new ObjectId(), name, normalized, salt, key, kills: 0, deaths: 0, createdAt: new Date() }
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
      }
    } finally {
      pending--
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
  router.get('/me', async (req, res) => res.json({ user: await identify(req) }))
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
  return { identify, record, sessionKey, events }
}
