import type { Hash, NumberToHexErrorType } from 'viem'
import { numberToHex } from 'viem/utils'
import type { RequestErrorType } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { EpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'

export type GetSkippedBlocksByEpochParameters =
  | {
      /**
       * @default 'latest_state'
       */
      epochTag?: EpochTag | undefined
      epochNumber?: never | undefined
    }
  | {
      epochTag?: never | undefined
      epochNumber?: EpochNumber | undefined
    }

export type GetSkippedBlocksByEpochReturnType = Hash[]
export type GetSkippedBlocksByEpochErrorType =
  | RequestErrorType
  | NumberToHexErrorType
  | ErrorType

export async function getSkippedBlocksByEpoch<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  {
    epochNumber,
    epochTag = 'latest_state',
  }: GetSkippedBlocksByEpochParameters = {},
): Promise<GetSkippedBlocksByEpochReturnType> {
  const _epochNumber =
    typeof epochNumber !== 'undefined' ? numberToHex(epochNumber) : undefined
  return client.request({
    method: 'cfx_getSkippedBlocksByEpoch',
    params: [_epochNumber || epochTag],
  })
}
