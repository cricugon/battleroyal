// The order and ranges define the wire format shared by the client and server.
// MongoDB stores the named fields so existing accounts need no migration.
const base = {
  body: 2, hair: 12, hairColor: 8, skin: 8, outfit: 8, glasses: 4
}
export const AVATAR_LIMITS = Object.freeze({ ...base, outfit: 16, glasses: 8, hat: 6 })
const fields = Object.keys(base)
const combinations = Object.values(AVATAR_LIMITS).reduce((a,b) => a*b)

export function isAvatar(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const keys = Object.keys(value)
  return keys.length === fields.length + Number(Object.hasOwn(value, 'hat')) &&
    keys.every(key => Object.hasOwn(AVATAR_LIMITS, key) && Number.isInteger(value[key]) &&
      value[key] >= 0 && value[key] < AVATAR_LIMITS[key])
}

// Keep frequent movement snapshots small. Reserve zero for no customization.
export function encodeAvatar(avatar) {
  if (!isAvatar(avatar)) return
  // Keep the original 49,152 codes intact. Extra pages select the new
  // outfits, face accessories and optional headwear without changing old saves.
  let code = (avatar.hat ?? 0) * 4 + 2 * Math.floor(avatar.glasses / base.glasses) +
    Math.floor(avatar.outfit / base.outfit)
  for (const key of fields) code = code * base[key] + avatar[key] % base[key]
  return code + 1
}

export function decodeAvatar(code) {
  if (!Number.isInteger(code) || code < 1 || code > combinations) return
  const avatar = {}
  let n = code - 1
  for (let i = fields.length - 1; i >= 0; i--) {
    const key = fields[i], limit = base[key]
    avatar[key] = n % limit
    n = Math.floor(n / limit)
  }
  avatar.outfit += (n % 2) * base.outfit
  avatar.glasses += (Math.floor(n / 2) % 2) * base.glasses
  if (n >= 4) avatar.hat = Math.floor(n / 4)
  return avatar
}
