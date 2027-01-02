import {
  BaseError,
  type BaseErrorType,
  type ConcatHexErrorType,
  type Keccak256ErrorType,
  type RecoverPublicKeyErrorType,
  type ToRlpErrorType,
  keccak256,
  recoverPublicKey,
} from 'viem'
import type { Address } from '../../accounts/types.js'
import {
  type PublicKeyToAddressErrorType,
  publicKeyToAddress,
} from '../../accounts/utils/publicKeyToAddress.js'
import type { Hex } from '../../types/misc.js'
import {
  type ParseTransactionErrorType,
  type ParseTransactionParameters,
  parseTransactionWithBody,
} from '../transaction/parseTransaction.js'
import { encodeTransactionBytes } from '../transaction/serializeTransaction.js'

export type RecoverTransactionAddressParameters<
  networkId extends number = number,
> = ParseTransactionParameters<Hex, networkId>

export type RecoverTransactionAddressReturnType<
  networkId extends number = number,
> = Address<networkId, 'user', false>

export type RecoverTransactionAddressErrorType =
  | BaseErrorType
  | ConcatHexErrorType
  | Keccak256ErrorType
  | ParseTransactionErrorType
  | PublicKeyToAddressErrorType
  | RecoverPublicKeyErrorType
  | ToRlpErrorType

/**
 * Recovers the sender of a signed Core Space transaction without an RPC call.
 *
 * @param serializedTransaction - Signed bytes, including the type prefix when present.
 * @param networkId - Network used to encode the recovered address.
 * @returns The sender's compact CIP-37 address.
 * @throws BaseError if the transaction is unsigned.
 */
export async function recoverTransactionAddress<
  const networkId extends number,
>({
  serializedTransaction,
  networkId,
}: RecoverTransactionAddressParameters<networkId>): Promise<
  RecoverTransactionAddressReturnType<networkId>
> {
  const { body, transaction } = parseTransactionWithBody({
    serializedTransaction,
    networkId,
  })
  const { type, r, s, v } = transaction
  if (v === undefined)
    throw new BaseError('Cannot recover the sender of an unsigned transaction.')

  // The signing hash covers the type prefix and unsigned transaction body.
  const publicKey = await recoverPublicKey({
    hash: keccak256(encodeTransactionBytes(type, body)),
    signature: { r, s, v },
  })
  return publicKeyToAddress({
    publicKey,
    networkId,
    verbose: false,
  })
}
