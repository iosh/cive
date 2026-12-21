import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { Chain } from '../../types/chain.js'
import type { TxPoolStatus } from '../../types/txpool.js'

export type GetTxPoolStatusReturnType = TxPoolStatus

export async function getTxPoolStatus<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
): Promise<GetTxPoolStatusReturnType> {
  const result = await client.request({
    method: 'txpool_status',
  })
  return {
    deferred: BigInt(result.deferred),
    ready: BigInt(result.ready),
    received: BigInt(result.received),
    unexecuted: BigInt(result.unexecuted),
  }
}
