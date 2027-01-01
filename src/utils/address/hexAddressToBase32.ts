import { type Hex, hexToBytes, numberToBytes } from 'viem'
import type { Address, AddressType } from '../../accounts/types.js'
import {
  ALPHABET,
  CHECKSUM_LENGTH,
  LOWERCASE_ALPHABET,
  VERSION_BYTE,
  getAddressChecksum,
} from './cip37.js'
import { convertBit } from './convertBit.js'
import { getAddressTypeByHexAddress } from './getAddressType.js'
import { getNetworkPrefixByNetworkId } from './getNetworkIdPrefixByNetworkId.js'

export type HexAddressToBase32Parameters<
  TNetworkId extends number | undefined = undefined,
  TVerbose extends boolean | undefined = undefined,
> = {
  hexAddress: Hex
  networkId: TNetworkId
  verbose?: TVerbose | undefined
}

export function hexAddressToBase32<
  TNetworkId extends number = number,
  TAddressType extends AddressType | undefined = undefined,
  TVerbose extends boolean | undefined = undefined,
>({
  hexAddress,
  networkId,
  verbose,
}: HexAddressToBase32Parameters<TNetworkId, TVerbose>): Address<
  TNetworkId,
  TAddressType,
  TVerbose
> {
  const networkName = getNetworkPrefixByNetworkId(networkId)
  const addressBytes = hexToBytes(hexAddress)

  const payload = new Uint8Array(1 + addressBytes.length)
  payload[0] = VERSION_BYTE
  payload.set(addressBytes, 1)

  const digits = convertBit(payload, 8, 5, true)

  const checksum = getAddressChecksum(networkName, digits, CHECKSUM_LENGTH)
  const checksumBytes = numberToBytes(checksum, { size: 5 })

  digits.push(...convertBit(checksumBytes, 8, 5, true))

  const alphabet = verbose ? ALPHABET : LOWERCASE_ALPHABET
  let encoded = ''
  for (const digit of digits) encoded += alphabet[digit]

  let prefix: string = networkName
  if (verbose) {
    const type = getAddressTypeByHexAddress(addressBytes)
    prefix = `${networkName}:type.${type}`.toUpperCase()
  }

  return `${prefix}:${encoded}` as Address<TNetworkId, TAddressType, TVerbose>
}
