import { numberToHex } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { EpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import type { TransactionReceipt } from '../../types/transaction.js'
import { formatTransactionReceipts } from '../../utils/formatters/transactionReceipt.js'

export type GetEpochReceiptsParameters = {
  /**
   * Whether to include eSpace (Ethereum space) transaction receipts in the result.
   * When enabled, each receipt includes the `space` field (`'native' | 'evm'`).
   * @default false
   */
  includeEthReceipts?: boolean | undefined
} & (
  | {
      /**
       * @default 'latest_state'
       */
      epochTag?: Exclude<EpochTag, 'latest_mined'> | undefined
      epochNumber?: never | undefined
    }
  | {
      epochTag?: never | undefined
      epochNumber?: EpochNumber | undefined
    }
)
export type GetEpochReceiptsReturnType = TransactionReceipt[][] | null

export async function getEpochReceipts<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  {
    epochNumber,
    includeEthReceipts = false,
    epochTag = 'latest_state',
  }: GetEpochReceiptsParameters = {},
): Promise<GetEpochReceiptsReturnType> {
  const _epochNumber =
    typeof epochNumber !== 'undefined' ? numberToHex(epochNumber) : undefined
  const result = await client.request({
    method: 'cfx_getEpochReceipts',
    params: [_epochNumber || epochTag, includeEthReceipts],
  })
  if (!result) return null
  return formatTransactionReceipts(result)
}
