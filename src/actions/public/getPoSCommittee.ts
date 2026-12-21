import { numberToHex } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { Chain } from '../../types/chain.js'
import type { PoSCommittee } from '../../types/pos.js'
import { formatPoSCommittee } from '../../utils/formatters/pos.js'

export type GetPoSCommitteeParameters = {
  blockNumber?: bigint | undefined
}

export type GetPoSCommitteeReturnType = PoSCommittee

export async function getPoSCommittee<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { blockNumber }: GetPoSCommitteeParameters = {},
): Promise<GetPoSCommitteeReturnType> {
  const result = await client.request({
    method: 'pos_getCommittee',
    params:
      typeof blockNumber !== 'undefined' ? [numberToHex(blockNumber)] : [],
  })
  return formatPoSCommittee(result)
}
