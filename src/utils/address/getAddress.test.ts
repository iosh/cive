import { expect, test } from 'vitest'
import { InvalidAddressError } from '../errors/address.js'
import { decodeBase32Address } from './decodeBase32Address.js'
import { getAddress } from './getAddress.js'
import { hexAddressToBase32 } from './hexAddressToBase32.js'

test('checks the verbose type separately from the network checksum', () => {
  const address = 'CFX:TYPE.USER:AAJP88PJC5MNXSPGRRKXB5ZERJPDUN3FD2XR1KENU2'

  expect(getAddress(address)).toBe(address)

  expect(() => getAddress(address.replace('USER', 'CONTRACT'))).toThrow(
    InvalidAddressError,
  )

  expect(() => getAddress(address.replace('CFX:', 'CFXTEST:'))).toThrow(
    InvalidAddressError,
  )
})

test('never decodes invalid payload or checksum characters as zero', () => {
  // Both the first and last digits are 'a', the Base32 encoding of zero.
  const address = 'net201029:aamx7s8g19hs0zg2793wkv6bfefkmng0bubdy0txaa'

  expect(getAddress(address)).toBe(address)

  expect(() => getAddress(address.replace(':a', ':i'))).toThrow(
    InvalidAddressError,
  )

  expect(() => getAddress(address.replace(/a$/, 'q'))).toThrow(
    InvalidAddressError,
  )
})

test('round-trips the largest network ID through a CIP-37 prefix', () => {
  const hexAddress = '0x156f6c9df2f05f1e9c15b10dbebd8851c9b4842f'
  const networkId = 0xffffffff

  const address = hexAddressToBase32({ hexAddress, networkId })

  expect(decodeBase32Address({ address })).toMatchObject({
    address: hexAddress,
    networkId,
  })
})
