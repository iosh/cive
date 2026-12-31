import type { NumberToHexErrorType, RequestErrorType } from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { BlockHashOrEpochNumber } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import { formatEpochParameter } from './internal/formatEpochParameter.js'

export type GetBalanceParameters = {
  address: Address
} & BlockHashOrEpochNumber

export type GetBalanceReturnType = bigint

export type GetBalanceErrorType =
  | RequestErrorType
  | NumberToHexErrorType
  | ErrorType

export async function getBalance<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { address, ...epoch }: GetBalanceParameters,
): Promise<GetBalanceReturnType> {
  const balance = await client.request({
    method: 'cfx_getBalance',
    params: [address, formatEpochParameter(epoch)],
  })

  return BigInt(balance)
}
