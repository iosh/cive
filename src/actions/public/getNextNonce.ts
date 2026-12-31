import type { NumberToHexErrorType, RequestErrorType } from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { BlockHashOrEpochNumber } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import { getTxPoolNextNonce } from './getTxPoolNextNonce.js'
import { formatEpochParameter } from './internal/formatEpochParameter.js'

export type GetNextNonceParameters = {
  address: Address
  /**
   * Whether to query `txpool_nextNonce` first. Ignored for `blockHash` queries.
   * Defaults to `true` when no epoch is specified, and `false` otherwise.
   */
  tryTxPool?: boolean | undefined
} & BlockHashOrEpochNumber

export type GetNextNonceReturnType = number

export type GetNextNonceErrorType =
  | RequestErrorType
  | NumberToHexErrorType
  | ErrorType

export async function getNextNonce<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { address, tryTxPool, ...epoch }: GetNextNonceParameters,
): Promise<GetNextNonceReturnType> {
  const selector = formatEpochParameter(epoch)
  const shouldTryTxPool =
    epoch.blockHash === undefined &&
    (tryTxPool ??
      (epoch.epochNumber === undefined && epoch.epochTag === undefined))

  if (shouldTryTxPool) {
    try {
      return await getTxPoolNextNonce(client, { address })
    } catch {}
  }
  const nonce = await client.request({
    method: 'cfx_getNextNonce',
    params: [address, selector],
  })
  return Number(nonce)
}
