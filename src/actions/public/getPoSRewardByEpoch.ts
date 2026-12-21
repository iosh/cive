import { numberToHex } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { EpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import type { PoSRewards } from '../../types/pos.js'
import { formatPosRewards } from '../../utils/formatters/pos.js'

export type GetPoSRewardByEpochParameters =
  | {
      epochNumber?: EpochNumber | undefined
      epochTag?: never | undefined
    }
  | {
      epochNumber?: never | undefined
      /**
       * @default 'latest_state'
       */
      epochTag?: EpochTag | undefined
    }

export type GetPoSRewardByEpochReturnType = PoSRewards | undefined

export async function getPoSRewardByEpoch<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  {
    epochNumber,
    epochTag = 'latest_state',
  }: GetPoSRewardByEpochParameters = {},
): Promise<GetPoSRewardByEpochReturnType> {
  const _epochNumber =
    typeof epochNumber !== 'undefined' ? numberToHex(epochNumber) : undefined
  const result = await client.request({
    method: 'cfx_getPoSRewardByEpoch',
    params: [_epochNumber || epochTag],
  })

  if (result === null) return undefined

  return formatPosRewards(result)
}
