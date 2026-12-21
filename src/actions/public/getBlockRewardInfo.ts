import { numberToHex } from 'viem/utils'
import type { RequestErrorType } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { EpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import type { Reward } from '../../types/reward.js'
import { formatReward } from '../../utils/formatters/reward.js'

export type GetBlockRewardInfoParameters =
  | {
      epochTag?: Exclude<EpochTag, 'latest_mined' | 'latest_state'> | undefined
      epochNumber?: never | undefined
    }
  | {
      epochTag?: never | undefined
      epochNumber?: EpochNumber | undefined
    }

export type GetBlockRewardInfoReturnType = Reward[]
export type GetBlockRewardInfoErrorType = RequestErrorType | ErrorType

export async function getBlockRewardInfo<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  {
    epochNumber,
    epochTag = 'latest_checkpoint',
  }: GetBlockRewardInfoParameters = {},
): Promise<GetBlockRewardInfoReturnType> {
  const _epochNumber =
    typeof epochNumber !== 'undefined' ? numberToHex(epochNumber) : undefined

  const result = await client.request({
    method: 'cfx_getBlockRewardInfo',
    params: [_epochNumber || epochTag],
  })

  return result.map(formatReward)
}
