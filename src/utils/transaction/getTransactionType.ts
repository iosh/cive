import {
  InvalidSerializableTransactionError,
  type InvalidSerializableTransactionErrorType,
} from 'viem'
import type { ErrorType } from '../../errors/utils.js'
import type {
  TransactionRequestGeneric,
  TransactionSerializableGeneric,
} from '../../types/transaction.js'
import type { OneOf } from '../../types/utils.js'

type TransactionInput = OneOf<
  TransactionSerializableGeneric | TransactionRequestGeneric
>

// A gas price selects CIP-2930 only when an access list is present.
type GasPriceType<transaction extends TransactionInput> = Extract<
  transaction['gasPrice'],
  bigint
> extends never
  ? never
  : transaction extends { accessList: readonly unknown[] }
    ? 'eip2930'
    : Extract<transaction['accessList'], readonly unknown[]> extends never
      ? 'legacy'
      : 'legacy' | 'eip2930'

type InferredType<transaction extends TransactionInput> =
  | Extract<transaction['type'], string>
  | (transaction extends
      | { maxFeePerGas: bigint }
      | { maxPriorityFeePerGas: bigint }
      ? 'eip1559'
      : GasPriceType<transaction>)

export type GetTransactionType<
  transaction extends TransactionInput = TransactionSerializableGeneric,
> = transaction extends { type: infer type extends string }
  ? type
  : [InferredType<transaction>] extends [never]
    ? string
    : InferredType<transaction>

export type GetTransactionTypeErrorType =
  | InvalidSerializableTransactionErrorType
  | ErrorType

export function getTransactionType<const transaction extends TransactionInput>(
  transaction: transaction,
): GetTransactionType<transaction> {
  if (transaction.type !== undefined)
    return transaction.type as GetTransactionType<transaction>

  if (
    typeof transaction.maxFeePerGas !== 'undefined' ||
    typeof transaction.maxPriorityFeePerGas !== 'undefined'
  ) {
    return 'eip1559' as GetTransactionType<transaction>
  }

  if (typeof transaction.gasPrice !== 'undefined') {
    if (typeof transaction.accessList !== 'undefined')
      return 'eip2930' as GetTransactionType<transaction>
    return 'legacy' as GetTransactionType<transaction>
  }

  throw new InvalidSerializableTransactionError({ transaction })
}
