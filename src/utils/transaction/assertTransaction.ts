import {
  BaseError,
  type BaseErrorType,
  FeeCapTooHighError,
  type FeeCapTooHighErrorType,
  FeeConflictError,
  type FeeConflictErrorType,
  IntegerOutOfRangeError,
  type IntegerOutOfRangeErrorType,
  TipAboveFeeCapError,
  isHex,
  maxUint64,
  maxUint256,
} from 'viem'
import type { ErrorType } from '../../errors/utils.js'
import type { TransactionSerializableGeneric } from '../../types/transaction.js'
import { type IsAddressErrorType, isAddress } from '../address/isAddress.js'
import {
  InvalidAddressError,
  type InvalidAddressErrorType,
} from '../errors/address.js'

export type AssertTransactionErrorType =
  | BaseErrorType
  | InvalidAddressErrorType
  | FeeCapTooHighErrorType
  | FeeConflictErrorType
  | IntegerOutOfRangeErrorType
  | IsAddressErrorType
  | ErrorType

/**
 * Checks fields shared by transaction serialization and wallet requests.
 * A wallet may still need to choose the format and estimate missing fees.
 */
export function assertTransaction(transaction: TransactionSerializableGeneric) {
  const { data, to, nonce, gas, value, storageLimit, epochHeight } = transaction

  if (data !== undefined && !isHex(data, { even: true }))
    throw new BaseError('Transaction data must be a whole number of bytes.')
  if (to != null && !isAddress(to))
    throw new InvalidAddressError({ address: to })
  if (nonce !== undefined && (!Number.isSafeInteger(nonce) || nonce < 0))
    throw new BaseError(
      'Transaction nonce must be a non-negative safe integer.',
    )

  assertTransactionFormat(transaction)
  assertUint(gas)
  assertUint(value)

  // Core Space stores these two fields as u64 in all three formats.
  assertUint(storageLimit, 64)
  assertUint(epochHeight, 64)
}

function assertTransactionFormat({
  type,
  accessList,
  gasPrice,
  maxFeePerGas,
  maxPriorityFeePerGas,
}: TransactionSerializableGeneric) {
  const hasDynamicFees =
    maxFeePerGas !== undefined || maxPriorityFeePerGas !== undefined

  if (gasPrice !== undefined && hasDynamicFees) throw new FeeConflictError()
  if (type === 'eip1559' && gasPrice !== undefined)
    throw new BaseError('CIP-1559 transactions cannot include `gasPrice`.')
  if ((type === 'legacy' || type === 'eip2930') && hasDynamicFees)
    throw new BaseError('Only CIP-1559 transactions can include fee caps.')
  if (type === 'legacy' && accessList !== undefined)
    throw new BaseError('Legacy transactions cannot include an access list.')

  const price = gasPrice !== undefined ? gasPrice : maxFeePerGas
  if (price !== undefined && price > maxUint256)
    throw new FeeCapTooHighError({ maxFeePerGas: price })
  assertUint(price)
  assertUint(maxPriorityFeePerGas)
}

function assertUint(value: bigint | number | undefined, bits: 64 | 256 = 256) {
  if (value === undefined) return
  if (typeof value !== 'bigint' && !Number.isSafeInteger(value))
    throw new BaseError(
      'Expected a bigint or a safe integer for a transaction quantity.',
    )

  const max = bits === 64 ? maxUint64 : maxUint256
  if (value >= 0 && value <= max) return

  const suffix = typeof value === 'bigint' ? 'n' : ''
  throw new IntegerOutOfRangeError({
    min: `0${suffix}`,
    max: `${max}${suffix}`,
    size: bits / 8,
    value: `${value}${suffix}`,
  })
}

/**
 * CIP-645 introduced this admission rule for CIP-1559 transactions. Apply it
 * to new requests so older transactions can still be decoded and re-encoded.
 */
export function assertFeeCap(
  maxFeePerGas: bigint | undefined,
  maxPriorityFeePerGas: bigint | undefined,
) {
  if (
    maxFeePerGas !== undefined &&
    maxPriorityFeePerGas !== undefined &&
    maxPriorityFeePerGas > maxFeePerGas
  )
    throw new TipAboveFeeCapError({ maxFeePerGas, maxPriorityFeePerGas })
}
