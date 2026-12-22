import assert from 'node:assert/strict'
import test from 'node:test'
import { AVATAR_LIMITS, isAvatar, encodeAvatar, decodeAvatar } from '../shared/avatar.js'
import { bodies, hairstyles, hairColors, skinColors, outfits, glasses, hats } from '../online/avatarCatalog.js'

const first = { body: 0, hair: 0, hairColor: 0, skin: 0, outfit: 0, glasses: 0 }

test('El catálogo y los códigos de aspecto de la partida admiten las mismas combinaciones', () => {
  assert.deepEqual(AVATAR_LIMITS, {
    body: bodies.length, hair: hairstyles.length, hairColor: hairColors.length,
    skin: skinColors.length, outfit: outfits.length, glasses: glasses.length, hat: hats.length
  })
  assert.equal(encodeAvatar(first), 1)
  assert.equal(encodeAvatar({ ...first, hat: 0 }), 1)
  const legacy = { body: 1, hair: 11, hairColor: 7, skin: 7, outfit: 7, glasses: 3 }
  assert.equal(encodeAvatar(legacy), 49152)
  assert.deepEqual(decodeAvatar(49152), legacy)
  const count = Object.values(AVATAR_LIMITS).reduce((a, b) => a * b)
  for (let code = 1; code <= count; code++) assert.equal(encodeAvatar(decodeAvatar(code)), code)
  for (const bad of [undefined, '1', 0, -1, 1.5, count + 1]) assert.equal(decodeAvatar(bad), undefined)
})

test('Los avatares exigen los seis índices originales y admiten un sombrero opcional', () => {
  for (const bad of [null, undefined, [], '0', {}, { ...first, id: 'otro' }]) {
    assert.equal(isAvatar(bad), false)
    assert.equal(encodeAvatar(bad), undefined)
  }
  for (const [key, count] of Object.entries(AVATAR_LIMITS)) {
    const { [key]: ignored, ...rest } = first
    assert.equal(isAvatar(rest), key === 'hat')
    for (const value of [-1, count, 0.1, '1', null, false, NaN, { index: 0 }]) {
      assert.equal(isAvatar({ ...rest, [key]: value }), false)
    }
    const last = { ...rest, [key]: count - 1 }
    assert.deepEqual(decodeAvatar(encodeAvatar(last)), last)
  }
})
