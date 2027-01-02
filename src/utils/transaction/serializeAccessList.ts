import {
  BaseError,
  type BaseErrorType,
  InvalidStorageKeySizeError,
  type InvalidStorageKeySizeErrorType,
  isHex,
} from 'viem'
import type { ErrorType } from '../../errors/utils.js'
import type { Hex } from '../../types/misc.js'
import type { ReadonlyAccessList } from '../../types/transaction.js'
import { base32AddressToHex } from '../address/base32AddressToHex.js'
import { type IsAddressErrorType, isAddress } from '../address/isAddress.js'
import {
  InvalidAddressError,
  type InvalidAddressErrorType,
} from '../errors/address.js'

export type SerializeAccessListErrorType =
  | BaseErrorType
  | InvalidStorageKeySizeErrorType
  | InvalidAddressErrorType
  | IsAddressErrorType
  | ErrorType

/**
 * Builds the RLP field shared by CIP-2930 and CIP-1559 transactions.
 * The order of both addresses and storage keys is part of the signing payload.
 *
 * @param accessList - CIP-37 addresses and their 32-byte storage keys.
 * @returns A list of `[address, storageKeys]` pairs with 20-byte hex addresses.
 * @throws InvalidAddressError if an address is invalid.
 * @throws InvalidStorageKeySizeError if a key is not 32 bytes long.
 * @throws BaseError if a key is not a hex byte string.
 */
export function serializeAccessList(
  accessList: ReadonlyAccessList = [],
): [Hex, readonly Hex[]][] {
  return accessList.map(({ address, storageKeys }) => {
    if (!isAddress(address)) throw new InvalidAddressError({ address })

    for (const key of storageKeys) {
      if (!isHex(key, { even: true }))
        throw new BaseError('Expected hexadecimal bytes for the storage key.')
      if (key.length !== 66)
        throw new InvalidStorageKeySizeError({ storageKey: key })
    }
    return [base32AddressToHex({ address }), storageKeys]
  })
}
