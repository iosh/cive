import type { Hex } from 'viem'
import type { Address } from '../../accounts/types.js'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { BlockHashOrEpochNumber } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import { formatEpochParameter } from './internal/formatEpochParameter.js'

export type GetStorageAtParameters = {
  address: Address
  slot: Hex
} & BlockHashOrEpochNumber

export type GetStorageAtReturnType = Hex | null

export async function getStorageAt<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { address, slot, ...epoch }: GetStorageAtParameters,
): Promise<GetStorageAtReturnType> {
  const data = await client.request({
    method: 'cfx_getStorageAt',
    params: [address, slot, formatEpochParameter(epoch)],
  })

  if (data === '0x') return null

  return data
}
