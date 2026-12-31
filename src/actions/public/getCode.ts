import type { Hex, NumberToHexErrorType } from 'viem'
import type { RequestErrorType } from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { BlockHashOrEpochNumber } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import { formatEpochParameter } from './internal/formatEpochParameter.js'

export type GetCodeParameters = {
  address: Address
} & BlockHashOrEpochNumber

export type GetCodeReturnType = Hex | undefined

export type GetCodeErrorType =
  | NumberToHexErrorType
  | RequestErrorType
  | ErrorType

export async function getCode<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { address, ...epoch }: GetCodeParameters,
): Promise<GetCodeReturnType> {
  const hex = await client.request({
    method: 'cfx_getCode',
    params: [address, formatEpochParameter(epoch)],
  })
  if (hex === '0x') return undefined
  return hex
}
