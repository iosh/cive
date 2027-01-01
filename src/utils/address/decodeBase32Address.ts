import { bytesToHex } from 'viem'
import type { Address, AddressType, HexAddress } from '../../accounts/types.js'
import {
  AddressTypeNotMatchError,
  InvalidAddressVersionError,
  MixedCaseAddressError,
} from '../../errors/address.js'
import { InvalidAddressError } from '../errors/address.js'
import {
  ALPHABET,
  CHECKSUM_LENGTH,
  LOWERCASE_ALPHABET,
  VERSION_BYTE,
  getAddressChecksum,
} from './cip37.js'
import { convertBit } from './convertBit.js'
import { getAddressTypeByHexAddress } from './getAddressType.js'
import { getNetworkIdByNetworkIdPrefix } from './getNetworkIdByNetworkIdPrefix.js'

const PAYLOAD_LENGTH = 34 // One version byte and a 20-byte address in Base32.

export type DecodeBase32AddressParameters<
  TNetworkId extends number | undefined = undefined,
  TAddressType extends AddressType | undefined = undefined,
  TVerbose extends boolean | undefined = undefined,
> = {
  address: Address<TNetworkId, TAddressType, TVerbose>
  strict?: boolean
}

export type DecodeBase32AddressReturnType = {
  address: HexAddress
  type: AddressType | 'unknown'
  networkId: number
}

export function decodeBase32Address<
  TNetworkId extends number | undefined = undefined,
  TAddressType extends AddressType | undefined = undefined,
  TVerbose extends boolean | undefined = undefined,
>({
  address,
  strict = true,
}: DecodeBase32AddressParameters<
  TNetworkId,
  TAddressType,
  TVerbose
>): DecodeBase32AddressReturnType {
  const isLowercase = address === address.toLowerCase()

  if (!isLowercase && address !== address.toUpperCase()) {
    throw new MixedCaseAddressError({ address })
  }

  // Keep a fourth part to detect extra separators after a verbose address.
  const parts = address.split(':', 4)

  if (parts.length !== 2 && parts.length !== 3) {
    throw new InvalidAddressError({ address })
  }

  const networkName = parts[0]
  const typeLabel = parts.length === 3 ? parts[1] : undefined
  const encoded = parts[parts.length - 1]

  if (encoded.length !== PAYLOAD_LENGTH + CHECKSUM_LENGTH) {
    throw new InvalidAddressError({ address })
  }

  const networkId = getNetworkIdByNetworkIdPrefix(networkName)
  const alphabet = isLowercase ? LOWERCASE_ALPHABET : ALPHABET
  const digits = new Uint8Array(encoded.length)

  for (let i = 0; i < encoded.length; i++) {
    const value = alphabet.indexOf(encoded[i])

    if (value < 0) throw new InvalidAddressError({ address })

    digits[i] = value
  }

  const [version, ...addressBytes] = convertBit(
    digits.subarray(0, PAYLOAD_LENGTH),
    5,
    8,
  )

  if (version !== VERSION_BYTE) {
    throw new InvalidAddressVersionError({ address })
  }

  const byteAddress = new Uint8Array(addressBytes)
  const type = getAddressTypeByHexAddress(byteAddress)

  if (typeLabel !== undefined && typeLabel.toLowerCase() !== `type.${type}`) {
    throw new AddressTypeNotMatchError({ address })
  }

  if (strict && getAddressChecksum(networkName, digits) !== 0n) {
    throw new InvalidAddressVersionError({ address })
  }

  return {
    address: bytesToHex(byteAddress),
    type,
    networkId,
  }
}
