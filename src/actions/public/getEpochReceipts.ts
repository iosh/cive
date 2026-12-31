import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { BlockHashOrEpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import type { TransactionReceipt } from '../../types/transaction.js'
import { formatTransactionReceipts } from '../../utils/formatters/transactionReceipt.js'
import { formatEpochParameter } from './internal/formatEpochParameter.js'

export type GetEpochReceiptsParameters = {
  /**
   * Whether to include eSpace (Ethereum space) transaction receipts in the result.
   * When enabled, each receipt includes the `space` field (`'native' | 'evm'`).
   * @default false
   */
  includeEthReceipts?: boolean | undefined
} & BlockHashOrEpochNumber<EpochTag>

export type GetEpochReceiptsReturnType = TransactionReceipt[][] | null

export async function getEpochReceipts<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { includeEthReceipts = false, ...epoch }: GetEpochReceiptsParameters = {},
): Promise<GetEpochReceiptsReturnType> {
  const result = await client.request({
    method: 'cfx_getEpochReceipts',
    params: [formatEpochParameter(epoch), includeEthReceipts],
  })
  if (!result) return null
  return formatTransactionReceipts(result)
}
