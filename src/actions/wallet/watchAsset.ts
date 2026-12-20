import type { RequestErrorType } from 'viem/utils'
import type { Account } from '../../accounts/types.js'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Chain } from '../../types/chain.js'
import type { WatchAssetParams } from '../../types/eip1193.js'

export type WatchAssetParameters = WatchAssetParams
export type WatchAssetReturnType = boolean
export type WatchAssetErrorType = RequestErrorType | ErrorType

/**
 * Adds a CRC20 / ERC20 token to the wallet's asset watchlist.
 *
 * - JSON-RPC Method: `wallet_watchAsset`
 */
export async function watchAsset<
  chain extends Chain | undefined,
  account extends Account | undefined = undefined,
>(
  client: Client<Transport, chain, account>,
  params: WatchAssetParameters,
): Promise<WatchAssetReturnType> {
  return client.request(
    {
      method: 'wallet_watchAsset',
      params,
    },
    { retryCount: 0 },
  )
}
