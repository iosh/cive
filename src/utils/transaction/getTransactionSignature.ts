import { secp256k1 } from '@noble/curves/secp256k1'
import { BaseError, InvalidSValueError, isHex, padHex } from 'viem'
import type { Signature } from '../../types/misc.js'
import type { TransactionSerializable } from '../../types/transaction.js'

/**
 * Reads a Core Space signature from a transaction or an explicit override.
 * The recovery bit is independent of the chain ID, so `v = 0` is valid.
 * RLP stores r and s as integers. Return both as 32-byte hex strings.
 */
export function getTransactionSignature(
  transaction: Pick<TransactionSerializable, 'r' | 's' | 'v' | 'yParity'>,
  signature?: Signature | undefined,
): Signature | undefined {
  const { r, s, v, yParity } = signature === undefined ? transaction : signature
  if (
    signature === undefined &&
    r === undefined &&
    s === undefined &&
    v === undefined &&
    yParity === undefined
  )
    return undefined

  const parity = v ?? (yParity === undefined ? undefined : BigInt(yParity))
  if (
    (parity !== 0n && parity !== 1n) ||
    (yParity !== undefined && Number(parity) !== yParity)
  )
    throw new BaseError('Expected a Core Space signature with `v` of 0 or 1.')
  if (!isHex(r) || !isHex(s) || r === '0x' || s === '0x')
    throw new BaseError('A transaction signature requires both `r` and `s`.')

  const padded = { r: padHex(r), s: padHex(s), v: parity }
  const parsed = new secp256k1.Signature(BigInt(padded.r), BigInt(padded.s))
  if (parsed.hasHighS()) throw new InvalidSValueError({ s: parsed.s })
  return padded
}
