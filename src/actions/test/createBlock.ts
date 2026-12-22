import { type RequestErrorType, numberToHex } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'
import type { Hash, Hex } from '../../types/misc.js'
import type { TransactionRequest } from '../../types/transaction.js'
import {
  type FormattedTransactionRequest,
  formatTransactionRequest,
} from '../../utils/formatters/transactionRequest.js'

export type CreateBlockParameters<
  TChain extends Chain | undefined = Chain | undefined,
> = {
  /** Hash of the parent block. */
  parent: Hash
  /** Optional referee block hashes. */
  referees?: readonly Hash[] | undefined
  /** Optional raw signed transactions or transaction requests. */
  transactions?:
    | readonly (Hex | FormattedTransactionRequest<TChain>)[]
    | undefined
  /** Optional Unix timestamp in seconds. */
  timestamp?: bigint | number | undefined
}

export type CreateBlockReturnType = Hash

export type CreateBlockErrorType = RequestErrorType | ErrorType

export async function createBlock<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { parent, referees, transactions, timestamp }: CreateBlockParameters<TChain>,
): Promise<CreateBlockReturnType> {
  const format =
    client.chain?.formatters?.transactionRequest?.format ||
    formatTransactionRequest

  return client.request({
    method: 'xcfx_createBlock',
    params: [
      {
        parent,
        ...(typeof referees !== 'undefined' ? { referees } : {}),
        ...(typeof transactions !== 'undefined'
          ? {
              transactions: transactions.map((tx) =>
                typeof tx === 'string' ? tx : format(tx as TransactionRequest),
              ),
            }
          : {}),
        ...(typeof timestamp !== 'undefined'
          ? { timestamp: numberToHex(timestamp) }
          : {}),
      },
    ],
  })
}
