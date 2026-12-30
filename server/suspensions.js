const clock = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'medium'
})

export class AccountSuspended extends Error {
  constructor({ until, reason }) {
    super('Acceso suspendido hasta el ' + clock.format(until) + ' (hora peninsular). El motivo es «' + reason + '».')
    this.data = { code: 'ACCOUNT_SUSPENDED', until: until.getTime() }
  }
}

// Solo el operador puede escribir órdenes en MongoDB. El plazo comienza
// cuando el servidor las recoge y nunca vuelve a empezar al reiniciar.
export async function setupSuspensions(db, disconnect) {
  const orders = db.collection('accountSuspensions')
  await orders.createIndex({ until: 1 }, { expireAfterSeconds: 0 })
  let active = new Map(), pending

  async function refresh() {
    const rows = await orders.find({ $or: [{ until: null }, { until: { $gt: new Date() } }] }).toArray()
    const next = new Map()
    for (let row of rows) {
      if (!row.until) {
        if (!Number.isSafeInteger(row.durationMs) || row.durationMs <= 0) continue
        // Si hay dos instancias durante un despliegue, solo una fija las fechas.
        const { _id, requestedAt } = row
        row = await orders.findOneAndUpdate({ _id, requestedAt, until: null }, [
          { $set: { startedAt: '$$NOW', until: { $add: ['$$NOW', '$durationMs'] } } }
        ], { returnDocument: 'after' }) ?? await orders.findOne({ _id })
      }
      if (row?.until > Date.now()) next.set(row._id.toHexString(), row)
    }
    active = next
    for (const [id, row] of active) disconnect(id, new AccountSuspended(row).message)
  }

  await refresh()
  const poll = setInterval(() => {
    pending ??= refresh().catch(error => console.error('Error al consultar suspensiones', error.name))
      .finally(() => { pending = null })
  }, 5000).unref()
  return {
    check(id) {
      const row = active.get(id)
      // No esperar al borrado del índice TTL ni al próximo sondeo.
      if (row?.until > Date.now()) throw new AccountSuspended(row)
    },
    async close() {
      clearInterval(poll)
      await pending
    }
  }
}
