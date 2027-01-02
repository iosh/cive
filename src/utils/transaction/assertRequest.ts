import type { TipAboveFeeCapErrorType } from 'viem'
import type { Account, Address } from '../../accounts/types.js'
import {
  type ParseAccountErrorType,
  parseAccount,
} from '../../accounts/utils/parseAccount.js'
import type { TransactionSerializableGeneric } from '../../types/transaction.js'
import { isAddress } from '../address/isAddress.js'
import { InvalidAddressError } from '../errors/address.js'
import {
  type AssertTransactionErrorType,
  assertFeeCap,
  assertTransaction,
} from './assertTransaction.js'

export type AssertRequestParameters = TransactionSerializableGeneric & {
  account?: Account | Address | undefined
}

export type AssertRequestErrorType =
  | AssertTransactionErrorType
  | ParseAccountErrorType
  | TipAboveFeeCapErrorType

/** Checks a wallet request before signing or sending it to a node. */
export function assertRequest(
  args: AssertRequestParameters,
  account = args.account ? parseAccount(args.account) : undefined,
) {
  if (account && !isAddress(account.address))
    throw new InvalidAddressError({ address: account.address })
  assertTransaction(args)
  assertFeeCap(args.maxFeePerGas, args.maxPriorityFeePerGas)
}
