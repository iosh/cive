import type { Hash } from 'viem'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { Chain } from '../../types/chain.js'
import type { LocalizedTrace } from '../../types/trace.js'
import { formatLocalizedTrace } from '../../utils/formatters/trace.js'

export type TraceTransactionParameters = {
  transactionHash: Hash
}

export type TraceTransactionReturnType = LocalizedTrace[] | null

export async function traceTransaction<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { transactionHash }: TraceTransactionParameters,
): Promise<TraceTransactionReturnType> {
  const result = await client.request({
    method: 'trace_transaction',
    params: [transactionHash],
  })

  if (!result) return null
  return result.map(formatLocalizedTrace)
}
