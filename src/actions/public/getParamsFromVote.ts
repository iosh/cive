import { numberToHex } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { EpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'

export type GetParamsFormVoteParameters =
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

export type GetParamsFormVoteReturnType = {
  powBaseReward: bigint
  interestRate: bigint
  storagePointProp: bigint
  baseFeeShareProp: bigint
}

export async function getParamsFromVote<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { epochNumber, epochTag = 'latest_state' }: GetParamsFormVoteParameters = {},
): Promise<GetParamsFormVoteReturnType> {
  const _epochNumber =
    typeof epochNumber !== 'undefined' ? numberToHex(epochNumber) : undefined

  const result = await client.request({
    method: 'cfx_getParamsFromVote',
    params: [_epochNumber || epochTag],
  })
  return {
    ...result,
    powBaseReward: BigInt(result.powBaseReward),
    interestRate: BigInt(result.interestRate),
    storagePointProp: BigInt(result.storagePointProp),
    baseFeeShareProp: BigInt(result.baseFeeShareProp),
  }
}
