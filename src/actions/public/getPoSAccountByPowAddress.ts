import { numberToHex } from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { Chain } from '../../types/chain.js'
import type { PoSAccount } from '../../types/pos.js'
import { formatPoSAccount } from '../../utils/formatters/pos.js'

export type GetPoSAccountByPowAddressParameters = {
  address: Address
  blockNumber?: bigint | undefined
}

export type GetPoSAccountByPowAddressReturnType = PoSAccount

export async function getPoSAccountByPowAddress<
  TChain extends Chain | undefined,
>(
  client: Client<Transport, TChain>,
  { address, blockNumber }: GetPoSAccountByPowAddressParameters,
): Promise<GetPoSAccountByPowAddressReturnType> {
  const _blockNumber =
    typeof blockNumber !== 'undefined' ? numberToHex(blockNumber) : undefined
  const result = await client.request({
    method: 'pos_getAccountByPowAddress',
    params:
      typeof _blockNumber !== 'undefined' ? [address, _blockNumber] : [address],
  })
  return formatPoSAccount(result)
}
