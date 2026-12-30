import { createHmac, randomBytes } from 'node:crypto'
import { isIP } from 'node:net'
import ipaddr from 'ipaddr.js'
import proxyaddr from 'proxy-addr'
import { recordReport } from './playerReports.js'

const clock = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'medium'
})
const suspended = row => row?.permanent === true || row?.until > Date.now()

export class AccountSuspended extends Error {
  constructor({ until, reason, permanent }, network = false) {
    const notice = permanent === true ? 'Acceso suspendido permanentemente.' :
      'Acceso suspendido hasta el ' + clock.format(until) + ' (hora peninsular).'
    super(notice + (network ? ' El bloqueo afecta a esta conexión.' : reason ? ' El motivo es «' + reason + '».' : ''))
    this.data = permanent === true ? { code: 'ACCOUNT_SUSPENDED', permanent: true, until: null } :
      { code: 'ACCOUNT_SUSPENDED', until: until.getTime() }
  }
}

// Las órdenes manuales arrancan al recogerlas. Las de convivencia ya
// llevan las fechas del cuarto reporte. Ninguna se renueva al reiniciar.
export async function setupSuspensions(db, connections, hops) {
  const orders = db.collection('accountSuspensions')
  await orders.createIndex({ until: 1 }, { expireAfterSeconds: 0 })
  await orders.createIndex({ reportExpiry: 1 }, {
    expireAfterSeconds: 0, partialFilterExpression: { requestedAt: null, until: null, permanent: null }
  })
  const { secret } = await db.collection('serverSettings').findOneAndUpdate(
    { _id: 'connectionKey' }, { $setOnInsert: { secret: randomBytes(32).toString('hex') } },
    { upsert: true, returnDocument: 'after' })
  const tags = new WeakMap()
  function tag(req) {
    if (tags.has(req)) return tags.get(req)
    const ip = clientIP(req, hops)
    const key = ip && createHmac('sha256', secret).update(ip).digest('hex')
    tags.set(req, key)
    return key
  }
  let active = new Map(), pending

  function blocked(key) {
    if (!key) return
    let result
    for (const row of active.values()) {
      if (!row.blockIp || !suspended(row) || !row.networks?.includes(key)) continue
      if (row.permanent === true) return row
      if (!result || row.until > result.until) result = row
    }
    return result
  }

  function disconnect() {
    for (const { id, key, end } of connections()) {
      const row = active.get(id)
      if (suspended(row)) end(new AccountSuspended(row).message)
      else {
        const network = blocked(key)
        if (network) end(new AccountSuspended(network, true).message)
      }
    }
  }

  // Solo se persisten huellas de conexiones autenticadas de la cuenta
  // señalada. Duran lo que dure la orden y no arrastran las demás
  // conexiones de un tercero que comparta esta IP.
  async function bind(row, key) {
    if (!row?.blockIp || !key || !suspended(row) || row.networks?.includes(key)) return
    const { _id, requestedAt, until } = row
    const scope = row.permanent === true ? { permanent: true } : { until }
    const result = await orders.updateOne({ _id, requestedAt, blockIp: true, ...scope }, { $addToSet: { networks: key } })
    if (!result.matchedCount) return
    const current = active.get(_id.toHexString())
    if (current?.blockIp && current.permanent === row.permanent &&
        current.requestedAt?.getTime() === requestedAt?.getTime() && current.until?.getTime() === until?.getTime()) {
      current.networks ??= []
      if (!current.networks.includes(key)) current.networks.push(key)
    }
  }

  async function refresh() {
    const rows = await orders.find({ $or: [
      { until: null, durationMs: { $gt: 0 } }, { until: { $gt: new Date() } }, { permanent: true }
    ] }).toArray()
    const next = new Map()
    for (let row of rows) {
      if (row.permanent === true) {
        // El alcance de red es opcional, también en las órdenes sin fecha.
        // Conservar las huellas ya confirmadas al retirar el plazo provisional.
        if (!row.startedAt || row.until != null || row.durationMs != null || (row.blockIp && !row.networkStartedAt)) {
          const { _id, requestedAt } = row
          row = await orders.findOneAndUpdate({ _id, requestedAt, permanent: true }, [
            { $set: {
              startedAt: { $ifNull: ['$startedAt', '$$NOW'] },
              networkStartedAt: { $cond: ['$blockIp', { $ifNull: ['$networkStartedAt', '$$NOW'] }, '$$REMOVE'] }
            } },
            { $unset: ['until', 'durationMs'] }
          ], { returnDocument: 'after' })
        }
      } else if (!row.until) {
        if (!Number.isSafeInteger(row.durationMs) || row.durationMs <= 0) continue
        // Si hay dos instancias durante un despliegue, solo una fija las fechas.
        const { _id, requestedAt } = row
        row = await orders.findOneAndUpdate({ _id, requestedAt, until: null, permanent: { $ne: true } }, [
          { $set: { startedAt: '$$NOW', until: { $add: ['$$NOW', '$durationMs'] } } }
        ], { returnDocument: 'after' }) ?? await orders.findOne({ _id })
      }
      if (suspended(row)) next.set(row._id.toHexString(), row)
    }
    active = next
    if (!active.size) return
    for (const { id, key } of connections()) await bind(active.get(id), key)
    disconnect()
  }

  // El sondeo anterior nunca debe reinstalar su copia tras una expulsión.
  function reload() {
    const task = (pending ?? Promise.resolve()).then(refresh)
    const done = task.catch(error => console.error('Error al consultar suspensiones', error.name))
      .finally(() => { if (pending === done) pending = null })
    pending = done
    return task
  }
  await refresh()
  const poll = setInterval(() => { if (!pending) reload() }, 5000).unref()
  return {
    tag,
    async report(targetId, reporter) {
      // Solo cuentan conexiones autenticadas y visibles en la lista, tanto
      // por socket como por los latidos de Individual y Contrarreloj.
      const live = [...connections()].filter(c => c.id === targetId)
      if (!live.length) return 'offline'
      const networks = [...new Set(live.map(c => c.key).filter(Boolean))]
      const result = await recordReport(orders, targetId, reporter, networks)
      if (result === 'suspended') await reload()
      return result
    },
    async check(req, id, switching = false) {
      const row = active.get(id)
      const key = tag(req)
      // No esperar al borrado del índice TTL ni al próximo sondeo.
      if (suspended(row) && (!switching || row.blockIp)) {
        if (row.blockIp && key && !row.networks?.includes(key)) {
          await bind(row, key)
          disconnect()
        }
        throw new AccountSuspended(row)
      }
      const network = blocked(key)
      if (network) throw new AccountSuspended(network, true)
    },
    async close() {
      clearInterval(poll)
      await pending
    }
  }
}

// Mismo número de saltos de confianza que Express, también para Socket.IO.
// Sin el proxy esperado nunca usamos la dirección de la propia pasarela.
export function clientIP(req, hops) {
  const value = proxyaddr.all(req)[hops]
  if (!isIP(value)) return null
  const ip = ipaddr.process(value)
  return ip.range() === 'unicast' ? ip.toString() : null
}
