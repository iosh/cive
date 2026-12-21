import { numberToHex } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { EpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'

export type GetFeeBurntParameters =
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

export type GetFeeBurntReturnType = bigint

export async function getFeeBurnt<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { epochNumber, epochTag }: GetFeeBurntParameters = {},
): Promise<GetFeeBurntReturnType> {
  const _epochNumber =
    typeof epochNumber !== 'undefined' ? numberToHex(epochNumber) : undefined
  const epoch = _epochNumber || epochTag
  const result = await client.request({
    method: 'cfx_getFeeBurnt',
    ...(epoch ? { params: [epoch] } : {}),
  })
  return BigInt(result)
}
