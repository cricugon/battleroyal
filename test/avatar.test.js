import assert from 'node:assert/strict'
import test from 'node:test'
import { AVATAR_LIMITS, isAvatar, encodeAvatar, decodeAvatar } from '../shared/avatar.js'
import { bodies, hairstyles, hairColors, skinColors, outfits, glasses } from '../online/avatarCatalog.js'

const first = { body: 0, hair: 0, hairColor: 0, skin: 0, outfit: 0, glasses: 0 }

test('El catálogo y los códigos de aspecto de la partida admiten las mismas combinaciones', () => {
  assert.deepEqual(AVATAR_LIMITS, {
    body: bodies.length, hair: hairstyles.length, hairColor: hairColors.length,
    skin: skinColors.length, outfit: outfits.length, glasses: glasses.length
  })
  assert.equal(encodeAvatar(first), 1)
  const count = Object.values(AVATAR_LIMITS).reduce((a, b) => a * b)
  for (let code = 1; code <= count; code++) assert.equal(encodeAvatar(decodeAvatar(code)), code)
  for (const bad of [undefined, '1', 0, -1, 1.5, count + 1]) assert.equal(decodeAvatar(bad), undefined)
})

test('Los avatares exigen seis índices enteros del catálogo y ningún otro campo', () => {
  for (const bad of [null, undefined, [], '0', {}, { ...first, id: 'otro' }]) {
    assert.equal(isAvatar(bad), false)
    assert.equal(encodeAvatar(bad), undefined)
  }
  for (const [key, count] of Object.entries(AVATAR_LIMITS)) {
    const { [key]: ignored, ...rest } = first
    assert.equal(isAvatar(rest), false)
    for (const value of [-1, count, 0.1, '1', null, false, NaN, { index: 0 }]) {
      assert.equal(isAvatar({ ...rest, [key]: value }), false)
    }
    const last = { ...rest, [key]: count - 1 }
    assert.deepEqual(decodeAvatar(encodeAvatar(last)), last)
  }
})
