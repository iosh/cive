import {
  BaseError,
  type BaseErrorType,
  type ConcatHexErrorType,
  type FromRlpReturnType,
  InvalidChainIdError,
  type InvalidChainIdErrorType,
  type InvalidSValueErrorType,
  type NumberToHexErrorType,
  type PadHexErrorType,
  type ToRlpErrorType,
  concatHex,
  numberToHex,
  toRlp,
  trim,
} from 'viem'
import { transactionPrefixes } from '../../constants/transaction.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Hex, Signature } from '../../types/misc.js'
import type {
  ReadonlyAccessList,
  TransactionSerializable,
  TransactionSerializableGeneric,
  TransactionSerialized,
  TransactionType,
} from '../../types/transaction.js'
import type { OneOf } from '../../types/utils.js'
import { base32AddressToHex } from '../address/base32AddressToHex.js'
import {
  type AssertTransactionErrorType,
  assertTransaction,
} from './assertTransaction.js'
import { getTransactionSignature } from './getTransactionSignature.js'
import {
  type GetTransactionType,
  type GetTransactionTypeErrorType,
  getTransactionType,
} from './getTransactionType.js'
import { getUnsignedTransactionFields } from './getUnsignedTransactionFields.js'
import {
  type SerializeAccessListErrorType,
  serializeAccessList,
} from './serializeAccessList.js'

type SerializableInput = TransactionSerializable<
  bigint,
  number,
  ReadonlyAccessList
>

export type SerializedTransactionReturnType<
  transaction extends SerializableInput = TransactionSerializable,
  _transactionType extends TransactionType = GetTransactionType<transaction>,
> = TransactionSerialized<_transactionType>

export type SerializeTransactionFn<
  transaction extends TransactionSerializableGeneric = TransactionSerializable,
  _transactionType extends TransactionType = string,
> = (
  transaction: OneOf<TransactionSerializable | transaction>,
  signature?: Signature | undefined,
) => TransactionSerialized<_transactionType>

export type SerializeTransactionErrorType =
  | AssertTransactionErrorType
  | BaseErrorType
  | ConcatHexErrorType
  | GetTransactionTypeErrorType
  | InvalidChainIdErrorType
  | InvalidSValueErrorType
  | NumberToHexErrorType
  | PadHexErrorType
  | SerializeAccessListErrorType
  | ToRlpErrorType
  | ErrorType

/**
 * Serializes a Core Space transaction for signing or broadcasting.
 *
 * @param transaction - Transaction fields, optionally including a signature
 *   from `parseTransaction`.
 * @param signature - Overrides any signature on the transaction.
 * @returns The signing payload when unsigned, or the raw bytes accepted by
 *   `cfx_sendRawTransaction` when signed.
 */
export function serializeTransaction<
  const transaction extends SerializableInput,
  _transactionType extends TransactionType = GetTransactionType<transaction>,
>(
  transaction: transaction,
  signature?: Signature | undefined,
): SerializedTransactionReturnType<transaction, _transactionType>
export function serializeTransaction(
  transaction: SerializableInput,
  signature_?: Signature,
): Hex {
  const fields = getUnsignedTransactionFields(transaction)
  const type = getTransactionType(fields)
  const { chainId = type === 'legacy' ? 1 : undefined } = fields
  if (
    chainId === undefined ||
    !Number.isInteger(chainId) ||
    chainId < 1 ||
    chainId > 0xffffffff
  )
    throw new InvalidChainIdError({ chainId })
  if (type !== 'legacy' && type !== 'eip2930' && type !== 'eip1559')
    throw new BaseError(`Unsupported Core Space transaction type "${type}".`)

  assertTransaction(fields)
  const tx = serializeFields(fields, chainId)
  const signature = getTransactionSignature(transaction, signature_)

  if (type === 'eip1559') return serializeTransactionEIP1559(tx, signature)
  if (type === 'eip2930') return serializeTransactionEIP2930(tx, signature)
  return serializeTransactionLegacy(tx, signature)
}

type SerializedFields = ReturnType<typeof serializeFields>

function serializeFields(tx: TransactionSerializableGeneric, chainId: number) {
  // RLP integers use the shortest byte string. Zero is the empty byte
  // string (encoded as 0x80), while a zero byte would encode as 0x00.
  return {
    nonce: tx.nonce ? numberToHex(tx.nonce) : '0x',
    gasPrice: tx.gasPrice ? numberToHex(tx.gasPrice) : '0x',
    maxPriorityFeePerGas: tx.maxPriorityFeePerGas
      ? numberToHex(tx.maxPriorityFeePerGas)
      : '0x',
    maxFeePerGas: tx.maxFeePerGas ? numberToHex(tx.maxFeePerGas) : '0x',
    gas: tx.gas ? numberToHex(tx.gas) : '0x',
    to: tx.to == null ? '0x' : base32AddressToHex({ address: tx.to }),
    value: tx.value ? numberToHex(tx.value) : '0x',
    storageLimit: tx.storageLimit ? numberToHex(tx.storageLimit) : '0x',
    epochHeight: tx.epochHeight ? numberToHex(tx.epochHeight) : '0x',
    chainId: numberToHex(chainId),
    data: tx.data ?? '0x',
    accessList: tx.accessList,
  } as const
}

function serializeTransactionLegacy(
  tx: SerializedFields,
  signature?: Signature,
) {
  return encodeTransactionBytes(
    'legacy',
    [
      tx.nonce,
      tx.gasPrice,
      tx.gas,
      tx.to,
      tx.value,
      tx.storageLimit,
      tx.epochHeight,
      tx.chainId,
      tx.data,
    ],
    signature,
  )
}

function serializeTransactionEIP2930(
  tx: SerializedFields,
  signature?: Signature,
) {
  return encodeTransactionBytes(
    'eip2930',
    [
      tx.nonce,
      tx.gasPrice,
      tx.gas,
      tx.to,
      tx.value,
      tx.storageLimit,
      tx.epochHeight,
      tx.chainId,
      tx.data,
      serializeAccessList(tx.accessList),
    ],
    signature,
  )
}

function serializeTransactionEIP1559(
  tx: SerializedFields,
  signature?: Signature,
) {
  return encodeTransactionBytes(
    'eip1559',
    [
      tx.nonce,
      tx.maxPriorityFeePerGas,
      tx.maxFeePerGas,
      tx.gas,
      tx.to,
      tx.value,
      tx.storageLimit,
      tx.epochHeight,
      tx.chainId,
      tx.data,
      serializeAccessList(tx.accessList),
    ],
    signature,
  )
}

/**
 * @internal Encodes the signing payload or signed transaction bytes.
 * The type prefix precedes the RLP list in both forms.
 */
export function encodeTransactionBytes(
  type: keyof typeof transactionPrefixes,
  body: readonly FromRlpReturnType<'hex'>[],
  signature?: Signature,
): Hex {
  const payload: readonly FromRlpReturnType<'hex'>[] = signature
    ? [
        body,
        signature.v ? numberToHex(signature.v) : '0x',
        trim(signature.r),
        trim(signature.s),
      ]
    : body
  return concatHex([transactionPrefixes[type], toRlp(payload)])
}
