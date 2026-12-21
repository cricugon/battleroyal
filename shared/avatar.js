// The order and ranges define the wire format shared by the client and server.
// MongoDB stores the named fields so existing accounts need no migration.
export const AVATAR_LIMITS = Object.freeze({
  body: 2, hair: 12, hairColor: 8, skin: 8, outfit: 8, glasses: 4
})
const fields = Object.keys(AVATAR_LIMITS)
const combinations = fields.reduce((n, key) => n * AVATAR_LIMITS[key], 1)

export function isAvatar(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === fields.length &&
    fields.every(key => Object.hasOwn(value, key) && Number.isInteger(value[key]) &&
      value[key] >= 0 && value[key] < AVATAR_LIMITS[key])
}

// Keep frequent movement snapshots small. Reserve zero for no customization.
export function encodeAvatar(avatar) {
  if (!isAvatar(avatar)) return
  let code = 0
  for (const key of fields) code = code * AVATAR_LIMITS[key] + avatar[key]
  return code + 1
}

export function decodeAvatar(code) {
  if (!Number.isInteger(code) || code < 1 || code > combinations) return
  const avatar = {}
  let n = code - 1
  for (let i = fields.length - 1; i >= 0; i--) {
    const key = fields[i], limit = AVATAR_LIMITS[key]
    avatar[key] = n % limit
    n = Math.floor(n / limit)
  }
  return avatar
}
