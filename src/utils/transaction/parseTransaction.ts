import {
  BaseError,
  type BaseErrorType,
  type FromRlpErrorType,
  type FromRlpReturnType,
  type HexToNumberErrorType,
  InvalidChainIdError,
  type InvalidChainIdErrorType,
  type InvalidSValueErrorType,
  type PadHexErrorType,
  RlpNonCanonicalError,
  fromRlp,
  hexToNumber,
  isHex,
} from 'viem'
import type { Address } from '../../accounts/types.js'
import { transactionPrefixes } from '../../constants/transaction.js'
import {
  InvalidNetworkIdError,
  type InvalidNetworkIdErrorType,
} from '../../errors/address.js'
import type { ErrorType } from '../../errors/utils.js'
import type { FeeValuesEIP1559, FeeValuesLegacy } from '../../types/fee.js'
import type { Hex, Signature } from '../../types/misc.js'
import type {
  AccessList,
  TransactionSerializedEIP1559,
  TransactionSerializedEIP2930,
  TransactionSerializedLegacy,
} from '../../types/transaction.js'
import type { OneOf } from '../../types/utils.js'
import { hexAddressToBase32 } from '../address/hexAddressToBase32.js'
import { isValidNetworkId } from '../address/isValidNetworkId.js'
import { getTransactionSignature } from './getTransactionSignature.js'

export type ParseTransactionParameters<
  serialized extends Hex = Hex,
  networkId extends number = number,
> = {
  /** Core Space signing payload or signed transaction bytes. */
  serializedTransaction: serialized
  /** Network used to encode CIP-37 addresses. Independent of the chain ID. */
  networkId: networkId
}

type CompactAddress<networkId extends number> = Address<
  networkId,
  undefined,
  false
>

type CoreTransactionType = keyof typeof transactionPrefixes
type RlpValue = FromRlpReturnType<'hex'>

type TransactionFormat<networkId extends number> =
  | ({ type: 'legacy'; accessList?: undefined } & FeeValuesLegacy)
  | ({
      type: 'eip2930'
      accessList: AccessList<CompactAddress<networkId>>
    } & FeeValuesLegacy)
  | ({
      type: 'eip1559'
      accessList: AccessList<CompactAddress<networkId>>
    } & FeeValuesEIP1559)

type SerializedType<serialized extends Hex> =
  serialized extends TransactionSerializedEIP1559
    ? 'eip1559'
    : serialized extends TransactionSerializedEIP2930
      ? 'eip2930'
      : serialized extends
            | TransactionSerializedLegacy
            | `0x${'c' | 'd' | 'e' | 'f' | 'C' | 'D' | 'E' | 'F'}${string}`
        ? 'legacy'
        : CoreTransactionType

type TransactionFields<networkId extends number> = {
  chainId: number
  data: Hex
  epochHeight: bigint
  gas: bigint
  nonce: number
  storageLimit: bigint
  /** Empty recipients represent contract creation. */
  to: CompactAddress<networkId> | null
  value: bigint
}

export type ParseTransactionReturnType<
  serialized extends Hex = Hex,
  networkId extends number = number,
> = TransactionFields<networkId> &
  Extract<TransactionFormat<networkId>, { type: SerializedType<serialized> }> &
  OneOf<Signature | {}>

export type ParseTransactionErrorType =
  | BaseErrorType
  | FromRlpErrorType
  | HexToNumberErrorType
  | InvalidChainIdErrorType
  | InvalidNetworkIdErrorType
  | InvalidSValueErrorType
  | PadHexErrorType
  | ErrorType

/**
 * Parses a Core Space signing payload or signed transaction without an RPC call.
 *
 * @param parameters - Transaction bytes and the network ID for CIP-37 addresses.
 * @returns The encoded fields, including `v`, `r` and `s` when signed. The
 *   sender is not encoded. Use `recoverTransactionAddress` to derive it.
 */
export function parseTransaction<
  const serialized extends Hex,
  const networkId extends number,
>(
  parameters: ParseTransactionParameters<serialized, networkId>,
): ParseTransactionReturnType<serialized, networkId> {
  return parseTransactionWithBody(parameters)
    .transaction as ParseTransactionReturnType<serialized, networkId>
}

const formats = {
  legacy: { count: 9, parse: parseTransactionLegacy },
  eip2930: { count: 10, parse: parseTransactionEIP2930 },
  eip1559: { count: 11, parse: parseTransactionEIP1559 },
} as const

/** @internal Keep the original RLP fields for sender recovery. */
export function parseTransactionWithBody({
  serializedTransaction,
  networkId,
}: ParseTransactionParameters): {
  body: readonly RlpValue[]
  transaction: ParseTransactionReturnType
} {
  if (typeof networkId !== 'number' || !isValidNetworkId(networkId))
    throw new InvalidNetworkIdError({ networkId })

  const { type, body, signature } = decodeTransactionBytes(
    serializedTransaction,
  )
  const fields = formats[type].parse(body, networkId)
  return { body, transaction: { ...fields, ...signature } }
}

function decodeTransactionBytes(serialized: Hex) {
  if (!isHex(serialized, { even: true }) || serialized === '0x')
    throw new BaseError('Expected non-empty transaction bytes in hexadecimal.')

  // conflux-rust's cfx_signTransaction can wrap signed typed bytes in a
  // single RLP string (0x80–0xbf). This wrapper is outside the transaction hash.
  const wrapped = /^0x[89ab]/i.test(serialized)
  const raw = wrapped ? fromRlp(serialized) : serialized
  if (typeof raw !== 'string')
    throw new BaseError(
      'Expected an RLP byte string around a typed transaction.',
    )

  const type = getSerializedTransactionType(raw)
  const payload = fromRlp(`0x${raw.slice(transactionPrefixes[type].length)}`)
  if (typeof payload === 'string')
    throw new BaseError('Expected a transaction field list.')

  // All three formats use RLP(body) for signing and RLP([body, v, r, s])
  // for the signed transaction. The type prefix precedes either form.
  const signed = payload.length === 4
  if (wrapped && (type === 'legacy' || !signed))
    throw new BaseError(
      'Only signed typed transactions can have an RLP wrapper.',
    )

  const body = signed ? payload[0] : payload
  const { count } = formats[type]
  if (typeof body === 'string' || body.length !== count)
    throw new BaseError(
      `Invalid ${type} transaction. Expected ${count} fields.`,
    )

  if (!signed) return { type, body }

  const [, v, r, s] = payload
  const signature = getTransactionSignature({
    v: BigInt(parseIntegerHex(v, 'v', 1)),
    r: parseIntegerHex(r, 'r'),
    s: parseIntegerHex(s, 's'),
  })
  return { type, body, signature }
}

function getSerializedTransactionType(raw: Hex): CoreTransactionType {
  if (raw.startsWith(transactionPrefixes.eip1559)) return 'eip1559'
  if (raw.startsWith(transactionPrefixes.eip2930)) return 'eip2930'

  // Legacy transactions start directly with an RLP list (0xc0–0xff).
  if (/^0x[c-f]/i.test(raw)) return 'legacy'
  throw new BaseError('Unsupported Core Space transaction type.')
}

function parseTransactionLegacy(body: readonly RlpValue[], networkId: number) {
  const [
    nonce,
    gasPrice,
    gas,
    to,
    value,
    storageLimit,
    epochHeight,
    chainId,
    data,
  ] = body
  return {
    ...parseCommonFields(
      { nonce, gas, to, value, storageLimit, epochHeight, chainId, data },
      networkId,
    ),
    type: 'legacy' as const,
    gasPrice: BigInt(parseIntegerHex(gasPrice, 'gasPrice')),
  }
}

function parseTransactionEIP2930(body: readonly RlpValue[], networkId: number) {
  const [
    nonce,
    gasPrice,
    gas,
    to,
    value,
    storageLimit,
    epochHeight,
    chainId,
    data,
    accessList,
  ] = body
  return {
    ...parseCommonFields(
      { nonce, gas, to, value, storageLimit, epochHeight, chainId, data },
      networkId,
    ),
    type: 'eip2930' as const,
    gasPrice: BigInt(parseIntegerHex(gasPrice, 'gasPrice')),
    accessList: parseAccessList(accessList, networkId),
  }
}

function parseTransactionEIP1559(body: readonly RlpValue[], networkId: number) {
  const [
    nonce,
    maxPriorityFeePerGas,
    maxFeePerGas,
    gas,
    to,
    value,
    storageLimit,
    epochHeight,
    chainId,
    data,
    accessList,
  ] = body
  return {
    ...parseCommonFields(
      { nonce, gas, to, value, storageLimit, epochHeight, chainId, data },
      networkId,
    ),
    type: 'eip1559' as const,
    maxPriorityFeePerGas: BigInt(
      parseIntegerHex(maxPriorityFeePerGas, 'maxPriorityFeePerGas'),
    ),
    maxFeePerGas: BigInt(parseIntegerHex(maxFeePerGas, 'maxFeePerGas')),
    accessList: parseAccessList(accessList, networkId),
  }
}

function parseCommonFields(
  fields: Record<keyof TransactionFields<number>, RlpValue>,
  networkId: number,
): TransactionFields<number> {
  const chainId = hexToNumber(parseIntegerHex(fields.chainId, 'chainId', 4))
  if (!chainId) throw new InvalidChainIdError({ chainId })

  return {
    nonce: hexToNumber(parseIntegerHex(fields.nonce, 'nonce')),
    gas: BigInt(parseIntegerHex(fields.gas, 'gas')),
    to: fields.to === '0x' ? null : parseAddress(fields.to, networkId),
    value: BigInt(parseIntegerHex(fields.value, 'value')),
    storageLimit: BigInt(
      parseIntegerHex(fields.storageLimit, 'storageLimit', 8),
    ),
    epochHeight: BigInt(parseIntegerHex(fields.epochHeight, 'epochHeight', 8)),
    chainId,
    data: parseBytes(fields.data, 'data'),
  }
}

function parseBytes(value: RlpValue, field: string, size?: number): Hex {
  if (typeof value !== 'string')
    throw new BaseError(`Invalid ${field}. Expected a byte string.`)
  if (size !== undefined && value.length !== 2 + size * 2)
    throw new BaseError(`Invalid ${field}. Expected ${size} bytes.`)
  return value
}

function parseIntegerHex(value: RlpValue, field: string, size = 32): Hex {
  const hex = parseBytes(value, field)

  // fromRlp accepts 0x00 as a byte string. As an integer, zero must be the
  // empty string and nonzero values must not have leading zero bytes.
  if (hex.startsWith('0x00'))
    throw new RlpNonCanonicalError({
      reason: `${field} has a leading zero byte`,
    })
  if (hex.length > 2 + size * 2)
    throw new BaseError(`${field} exceeds ${size * 8} bits.`)
  return hex === '0x' ? '0x0' : hex
}

function parseAddress(value: RlpValue, networkId: number) {
  return hexAddressToBase32({
    hexAddress: parseBytes(value, 'address', 20),
    networkId,
    verbose: false,
  })
}

function parseAccessList(value: RlpValue, networkId: number) {
  if (typeof value === 'string') throw new BaseError('Expected an access list.')

  return value.map((entry, index) => {
    if (
      typeof entry === 'string' ||
      entry.length !== 2 ||
      typeof entry[1] === 'string'
    )
      throw new BaseError(`Invalid access list entry at index ${index}.`)

    return {
      address: parseAddress(entry[0], networkId),
      storageKeys: entry[1].map((key) => parseBytes(key, 'storage key', 32)),
    }
  })
}
