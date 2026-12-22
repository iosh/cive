import type { RequestErrorType } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'
import type { Hex } from '../../types/misc.js'
import type { TransactionRequest } from '../../types/transaction.js'
import {
  type FormattedTransactionRequest,
  formatTransactionRequest,
} from '../../utils/formatters/transactionRequest.js'

export type ReorgParameters<
  TChain extends Chain | undefined = Chain | undefined,
> = {
  /** Number of epochs to replace, counted back from the latest epoch. */
  depth: number
  /** Transactions to include in the replacement blocks. */
  transactions?:
    | readonly {
        /** Index of the replacement block (`0` to `depth - 1`). */
        block: number
        /** Serialized signed raw transaction or transaction request object. */
        transaction: Hex | FormattedTransactionRequest<TChain>
      }[]
    | undefined
}

export type ReorgErrorType = RequestErrorType | ErrorType

export async function reorg<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { depth, transactions = [] }: ReorgParameters<TChain>,
): Promise<void> {
  const format =
    client.chain?.formatters?.transactionRequest?.format ||
    formatTransactionRequest

  await client.request({
    method: 'xcfx_reorg',
    params: [
      depth,
      transactions.map(
        ({ block, transaction }) =>
          [
            typeof transaction === 'string'
              ? transaction
              : format(transaction as TransactionRequest),
            block,
          ] as const,
      ),
    ],
  })
}
