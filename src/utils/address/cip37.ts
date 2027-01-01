import { polyMod } from './polyMod.js'

export const ALPHABET = 'ABCDEFGHJKMNPRSTUVWXYZ0123456789'
export const LOWERCASE_ALPHABET = ALPHABET.toLowerCase()

export const VERSION_BYTE = 0
export const CHECKSUM_LENGTH = 8

/** Encoding pads with eight zeros. Decoding includes the checksum in digits. */
export function getAddressChecksum(
  networkName: string,
  digits: ArrayLike<number>,
  padding = 0,
) {
  // The zero separator and any padding are already present in the new buffer.
  const offset = networkName.length + 1
  const input = new Uint8Array(offset + digits.length + padding)

  for (let i = 0; i < networkName.length; i++) {
    input[i] = networkName.charCodeAt(i) & 31
  }

  input.set(digits, offset)

  return polyMod(input)
}
