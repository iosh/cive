import { numberToHex } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { EpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import type { Supply } from '../../types/supply.js'
import { formatSupply } from '../../utils/formatters/supply.js'

export type GetSupplyInfoParameters =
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

export type GetSupplyInfoReturnType = Supply

export async function getSupplyInfo<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { epochNumber, epochTag }: GetSupplyInfoParameters = {},
): Promise<GetSupplyInfoReturnType> {
  const _epochNumber =
    typeof epochNumber !== 'undefined' ? numberToHex(epochNumber) : undefined
  const epoch = _epochNumber || epochTag
  const result = await client.request({
    method: 'cfx_getSupplyInfo',
    ...(epoch ? { params: [epoch] } : {}),
  })
  return formatSupply(result)
}
